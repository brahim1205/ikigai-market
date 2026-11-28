import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRepository } from '../repositories/userRepository';
import { RefreshTokenRepository } from '../repositories/refreshTokenRepository';
import { config } from '../../../core/config';
import { AuthenticationError, NotFoundError, ValidationError, AppError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import { RegisterInput, LoginInput, ForgotPasswordInput, ResetPasswordInput, ChangePasswordInput } from '../validators/authValidators';
import { prisma } from '../../../core/prisma/client';
import { Encryption } from '../../../core/utils/encryption';
import { AuditLogger } from '../../../core/utils/auditLogger';
import crypto from 'crypto';
import { NotificationService } from './notificationService';
import { BrevoService } from '../../../core/services/brevoService';
import { resetCodeEmail } from '../../../core/services/emailTemplates';

// Configuration for brute force protection
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

// Salt for code hashing - MUST be set in environment variables for production
const getCodeSalt = (): string => {
  const salt = process.env.PASSWORD_RESET_CODE_SALT;
  if (!salt) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('PASSWORD_RESET_CODE_SALT must be set in production environment');
    }
    // Development fallback - should NOT be used in production
    console.warn('WARNING: Using default salt for code hashing. Set PASSWORD_RESET_CODE_SALT in production.');
    return 'ikigai-market-dev-salt-do-not-use-in-prod';
  }
  return salt;
};

// Helper function to hash verification codes with salt
function hashCode(code: string, phone: string): string {
  const salt = getCodeSalt();
  return crypto.createHash('sha256').update(salt + code + phone).digest('hex');
}

// Helper function to verify code against hash (constant-time to prevent timing attacks)
function verifyCodeHash(code: string, phone: string, hash: string): boolean {
  // Validate hash format - SHA-256 produces 64 hex characters
  if (!hash || hash.length !== 64 || !/^[a-f0-9]+$/i.test(hash)) {
    // Invalid hash format - treat as mismatch (but still do constant-time operation)
    console.error('Invalid hash format detected in verifyCodeHash');
    const invalidHash = '0'.repeat(64);
    const codeHash = hashCode(code, phone);
    const buf1 = Buffer.from(codeHash, 'hex');
    const buf2 = Buffer.from(invalidHash, 'hex');
    const safeBuf1 = Buffer.alloc(32);
    const safeBuf2 = Buffer.alloc(32);
    buf1.copy(safeBuf1);
    buf2.copy(safeBuf2);
    return crypto.timingSafeEqual(safeBuf1, safeBuf2);
  }
  
  const codeHash = hashCode(code, phone);
  // Convert to buffers for timing-safe comparison
  const buf1 = Buffer.from(codeHash, 'hex');
  const buf2 = Buffer.from(hash, 'hex');
  
  // SHA-256 always produces 32 bytes (64 hex chars)
  // If stored hash is invalid (wrong length), treat as mismatch but still do timing-safe compare
  const expectedLength = 32; // SHA-256 output size
  
  // Create fixed-size buffers for constant-time comparison
  const safeBuf1 = Buffer.alloc(expectedLength);
  const safeBuf2 = Buffer.alloc(expectedLength);
  
  // Copy our hash (will be truncated if > 32 bytes, which shouldn't happen with SHA-256)
  buf1.copy(safeBuf1);
  // Copy stored hash (will be truncated if > 32 bytes, padded with zeros if < 32)
  buf2.copy(safeBuf2);
  
  // Always do timing-safe comparison to prevent timing attacks
  return crypto.timingSafeEqual(safeBuf1, safeBuf2);
}

// Cleanup function for old failed attempts - called by cron job only
// Exported for use by cleanup script
export async function cleanupOldAttempts(): Promise<void> {
  try {
    // Delete attempts that are older than the lockout duration
    const cutoffDate = new Date(Date.now() - LOCKOUT_DURATION_MS * 2);
    const result = await prisma.passwordResetAttempt.deleteMany({
      where: {
        lastAttempt: { lt: cutoffDate },
      },
    });
    console.log(`[Cleanup] Deleted ${result.count} old password reset attempt(s)`);
  } catch (error) {
    console.error('Error cleaning up old password reset attempts:', error);
  }
}

export class AuthService {
  private userRepository = new UserRepository();
  private refreshTokenRepository = new RefreshTokenRepository();

  async register(input: RegisterInput, req?: any) {
    // Check if user already exists

    const existingUser = await this.userRepository.findByPhone(input.phone);
    if (existingUser) {
      // Audit: Tentative d'inscription avec téléphone existant
      AuditLogger.logSecurityIncident('DUPLICATE_PHONE_REGISTRATION', 'low', {
        ip: req?.ip || 'unknown',
        userAgent: req?.get('User-Agent'),
        description: "Tentative d'inscription avec numéro de téléphone déjà utilisé",
        metadata: { phone: input.phone },
      });

      throw new ValidationError('Ce numéro de téléphone est déjà utilisé', [
        { field: 'phone', message: 'Un compte existe déjà avec ce numéro de téléphone' },
      ]);
    }

    if (input.email) {
      const existingEmail = await this.userRepository.findByEmail(input.email);
      if (existingEmail) {
        // Audit: Tentative d'inscription avec email existant
        AuditLogger.logSecurityIncident('DUPLICATE_EMAIL_REGISTRATION', 'low', {
          ip: req?.ip || 'unknown',
          userAgent: req?.get('User-Agent'),
          description: "Tentative d'inscription avec email déjà utilisé",
          metadata: { email: input.email },
        });

        throw new ValidationError('Cet email est déjà utilisé', [
          { field: 'email', message: 'Un compte existe déjà avec cet email' },
        ]);
      }
    }

    // Hash password

    const hashedPassword = await bcrypt.hash(input.password, config.bcryptRounds);

    // Préparer les données avec chiffrement
    const userData: any = {
      phone: input.phone,
      full_name: input.full_name,
      password: hashedPassword,
    };

    if (input.email) {
      userData.email = input.email; // Garder pour compatibilité
      userData.encrypted_email = Encryption.encrypt(input.email);
      userData.email_hash = Encryption.hashForSearch(input.email);
    }

    // Create user

    const user = await this.userRepository.create(userData);

    // Prévenir les admins connectés (sans bloquer l'inscription si la notification échoue)
    if (user.role === 'client') {
      NotificationService.notifyNewUser(input.full_name, input.phone).catch((error) =>
        console.error('Notification nouvel utilisateur:', error)
      );
    }

    // Generate tokens

    const tokens = await this.generateTokens(user.id, user.role);

    const fullName = user.full_name || '';
    const [firstName, ...lastNameParts] = fullName.split(' ');

    const lastName = lastNameParts.join(' ');

    const roleMap = {
      client: 'CLIENT',
      admin: 'ADMIN',
    } as const;

    return {
      user: {
        id: user.id,
        phone: user.phone,
        firstName,
        lastName,
        email: user.email,
        role: roleMap[user.role as keyof typeof roleMap] || 'CLIENT',
      },
      tokens,
    };
  }

  async login(input: LoginInput) {
    let user: any;

    // Find user by phone or email
    if (input.phone) {
      user = await this.userRepository.findByPhone(input.phone);
    } else if (input.email) {
      user = await this.userRepository.findByEmail(input.email);
    }

    if (!user) {
      throw new AuthenticationError(
        'Téléphone, email ou mot de passe incorrect',
        ResponseCodes.AUTH_INVALID_CREDENTIALS
      );
    }

    // Verify password

    const isValidPassword = await bcrypt.compare(input.password, user.password);
    if (!isValidPassword) {
      throw new AuthenticationError(
        'Téléphone, email ou mot de passe incorrect',
        ResponseCodes.AUTH_INVALID_CREDENTIALS
      );
    }

    // Generate tokens

    const tokens = await this.generateTokens(user.id, user.role);

    const fullName = user.full_name || '';
    const [firstName, ...lastNameParts] = fullName.split(' ');

    const lastName = lastNameParts.join(' ');

    const roleMap = {
      client: 'CLIENT',
      admin: 'ADMIN',
    } as const;

    return {
      user: {
        id: user.id,
        phone: user.phone,
        firstName,
        lastName,
        email: user.email,
        role: roleMap[user.role as keyof typeof roleMap] || 'CLIENT',
      },
      tokens,
    };
  }

  async refreshToken(refreshToken: string) {
    // Find all refresh tokens for this user (we'll verify each one)
    // For now, we'll get the user ID from JWT payload first
    let decoded: any;
    try {
      decoded = jwt.verify(refreshToken, config.jwt.refreshTokenSecret) as any;
    } catch (error) {
      throw new AuthenticationError(
        'Token de rafraîchissement invalide',
        ResponseCodes.AUTH_INVALID_TOKEN
      );
    }

    const userId = decoded.userId;

    // Get user

    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('Utilisateur non trouvé', ResponseCodes.AUTH_USER_NOT_FOUND);
    }

    // Find valid refresh tokens for this user

    const storedTokens = await prisma.refreshToken.findMany({
      where: {
        user_id: userId,
        expires_at: {
          gt: new Date(),
        },
      },
    });

    // Check if any stored token matches

    let validToken = null;
    for (const token of storedTokens) {
      const isValid = await this.refreshTokenRepository.verifyTokenHash(
        refreshToken,
        token.token_hash
      );
      if (isValid) {
        validToken = token;
        break;
      }
    }

    if (!validToken) {
      throw new AuthenticationError(
        'Token de rafraîchissement invalide',
        ResponseCodes.AUTH_INVALID_TOKEN
      );
    }

    // Delete old refresh token
    await this.refreshTokenRepository.deleteByTokenHash(validToken.token_hash);

    // Generate new tokens

    const tokens = await this.generateTokens(user.id, user.role);

    const fullName = user.full_name || '';
    const [firstName, ...lastNameParts] = fullName.split(' ');

    const lastName = lastNameParts.join(' ');

    const roleMap = {
      client: 'CLIENT',
      admin: 'ADMIN',
    } as const;

    return {
      user: {
        id: user.id,
        phone: user.phone,
        firstName,
        lastName,
        email: user.email,
        role: roleMap[user.role as keyof typeof roleMap] || 'CLIENT',
      },
      tokens,
    };
  }

  async logout(userId: string) {
    // Delete all refresh tokens for user
    await this.refreshTokenRepository.deleteByUserId(userId);
  }

  async forgotPassword(input: ForgotPasswordInput & { ip?: string }) {
    const clientIp = input.ip || 'unknown';
    
    // Find user by phone
    const user = await this.userRepository.findByPhone(input.phone);
    
    // Always return success to prevent phone enumeration
    // But only send code if user exists
    if (user) {
      // Generate 6-digit secure verification code using crypto
      const code = crypto.randomInt(100000, 999999).toString();
      
      // Hash the code before storing in database (security best practice)
      const codeHash = hashCode(code, input.phone);
      
      // Store code with 10 minute expiration in database
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
      
      try {
        // Supprimer les anciens codes non utilisés pour ce téléphone
        await prisma.passwordResetCode.deleteMany({
          where: {
            phone: input.phone,
            usedAt: null,
          },
        });
        
        // Créer le nouveau code (stocker uniquement le hash)
        await prisma.passwordResetCode.create({
          data: {
            phone: input.phone,
            codeHash,
            expiresAt,
          },
        });
      } catch (error) {
        console.error('Erreur création code de réinitialisation:', error);
        throw new AppError('Erreur de traitement. Réessayez plus tard.', ResponseCodes.INTERNAL_SERVER_ERROR);
      }
      
      // Envoi du code par SMS (et par email si le compte en a un), via Brevo.
      // La réponse reste identique quoi qu'il arrive, pour ne pas révéler l'existence du compte.
      await this.sendResetCode(user, input.phone, code);
      
      // Audit log avec l'IP du client
      AuditLogger.logSecurityIncident('PASSWORD_RESET_REQUESTED', 'low', {
        ip: clientIp,
        userId: user.id,
        description: 'Demande de réinitialisation de mot de passe',
        metadata: { phone: input.phone },
      });
    }
    
    // Always return success
    return { message: 'Si un compte existe avec ce numéro, un code de vérification sera envoyé' };
  }

  async resetPassword(input: ResetPasswordInput & { ip?: string }) {
    const clientIp = input.ip || 'unknown';
    
    // Check for locked account due to too many failed attempts (from database)
    const lockedAttempt = await prisma.passwordResetAttempt.findFirst({
      where: {
        phone: input.phone,
        lockedUntil: { gt: new Date() },
      },
    });
    
    if (lockedAttempt) {
      const remainingMinutes = Math.ceil((lockedAttempt.lockedUntil!.getTime() - Date.now()) / 60000);
      throw new ValidationError(`Trop de tentatives incorrectes. Réessayez dans ${remainingMinutes} minute(s)`, []);
    }
    
    // Find user by phone
    const user = await this.userRepository.findByPhone(input.phone);
    
    if (!user) {
      throw new ValidationError('Utilisateur non trouvé', []);
    }
    
    // Chercher le code de vérification valide en base de données
    const storedCode = await prisma.passwordResetCode.findFirst({
      where: {
        phone: input.phone,
        usedAt: null,
        expiresAt: { gt: new Date() }, // Pas expiré
      },
      orderBy: { createdAt: 'desc' }, // Le plus récent
    });
    
    if (!storedCode) {
      throw new ValidationError('Code de vérification invalide ou expiré', []);
    }
    
    // Verify the code using hash comparison (constant-time to prevent timing attacks)
    const isCodeValid = verifyCodeHash(input.verificationCode, input.phone, storedCode.codeHash);
    
    if (!isCodeValid) {
      // Track failed attempts in database for brute force protection
      // Use upsert for atomic operation to avoid race conditions
      const newCount = await prisma.passwordResetAttempt.upsert({
        where: { phone: input.phone },
        update: {
          attempts: { increment: 1 },
          ip: clientIp,
          lastAttempt: new Date(),
          lockedUntil: undefined, // Will be set below if needed
        },
        create: {
          phone: input.phone,
          ip: clientIp,
          attempts: 1,
          lockedUntil: null,
          lastAttempt: new Date(),
        },
      });
      
      // Check if we need to lock the account
      const attemptCount = newCount.attempts;
      if (attemptCount >= MAX_FAILED_ATTEMPTS) {
        // Update to lock the account
        await prisma.passwordResetAttempt.update({
          where: { phone: input.phone },
          data: {
            lockedUntil: new Date(Date.now() + LOCKOUT_DURATION_MS),
          },
        });
        
        AuditLogger.logSecurityIncident('PASSWORD_RESET_ACCOUNT_LOCKED', 'high', {
          ip: clientIp,
          userId: user.id,
          description: 'Compte verrouillé après trop de tentatives de code',
          metadata: { phone: input.phone, attempts: attemptCount },
        });
        throw new ValidationError('Trop de tentatives incorrectes. Compte verrouillé pour 15 minutes', []);
      }
      
      AuditLogger.logSecurityIncident('PASSWORD_RESET_INVALID_CODE', 'medium', {
        ip: clientIp,
        userId: user.id,
        description: 'Code de vérification incorrect',
        metadata: { phone: input.phone, attemptNumber: attemptCount },
      });
      
      throw new ValidationError(`Code de vérification incorrect. Il vous reste ${MAX_FAILED_ATTEMPTS - attemptCount} tentatives`, []);
    }
    
    // Reset failed attempts counter on successful verification (delete from database)
    await prisma.passwordResetAttempt.deleteMany({
      where: { phone: input.phone },
    }).catch(() => { /* ignore if not found */ });
    
    // Audit log: code vérifié avec succès
    AuditLogger.logSecurityIncident('PASSWORD_RESET_CODE_VERIFIED', 'low', {
      ip: clientIp,
      userId: user.id,
      description: 'Code de vérification validé',
      metadata: { phone: input.phone },
    });
    
    // Marquer le code comme utilisé
    try {
      await prisma.passwordResetCode.update({
        where: { id: storedCode.id },
        data: { usedAt: new Date() },
      });
    } catch (error) {
      console.error('Erreur mise à jour code utilisé:', error);
      throw new AppError('Erreur de traitement', ResponseCodes.INTERNAL_SERVER_ERROR);
    }
    
    // Hash new password
    const hashedPassword = await bcrypt.hash(input.newPassword, config.bcryptRounds);
    
    // Update password using the update method
    await this.userRepository.update(user.id, { password: hashedPassword });
    
    // Delete all refresh tokens (force logout all devices)
    await this.refreshTokenRepository.deleteByUserId(user.id);
    
    // Audit log
    AuditLogger.logSecurityIncident('PASSWORD_RESET_SUCCESS', 'low', {
      ip: clientIp,
      userId: user.id,
      description: 'Mot de passe réinitialisé avec succès',
      metadata: { phone: input.phone },
    });
    
    return { message: 'Mot de passe réinitialisé avec succès' };
  }

  /** Envoie le code de réinitialisation ; un échec d'envoi est journalisé sans bloquer la demande. */
  private async sendResetCode(user: { encrypted_email?: string | null; full_name?: string | null }, phone: string, code: string) {
    // Texte sans accents : reste en encodage GSM (1 SMS = 160 caractères, moins cher)
    const sms = `IKIGAI Market : votre code de reinitialisation est ${code}. Valable 10 minutes. Ne le partagez avec personne.`;
    try {
      await BrevoService.sendSms({ phone, content: sms, tag: 'password-reset' });
    } catch (error) {
      console.error('[Auth] Envoi SMS du code impossible :', BrevoService.describeError(error));
    }

    let email: string | null = null;
    try {
      email = user.encrypted_email ? Encryption.decrypt(user.encrypted_email) : null;
    } catch {
      email = null;
    }
    if (!email) return;
    try {
      await BrevoService.sendEmail({
        to: [{ email, name: user.full_name ?? undefined }],
        subject: 'Votre code de réinitialisation IKIGAÏ Market',
        htmlContent: resetCodeEmail(user.full_name ?? '', code),
        textContent: `Bonjour,\n\nVotre code de réinitialisation est ${code}. Il est valable 10 minutes.\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.\n\nIKIGAÏ Market`,
        tags: ['password-reset'],
      });
    } catch (error) {
      console.error('[Auth] Envoi email du code impossible :', BrevoService.describeError(error));
    }
  }

  /**
   * Change le mot de passe d'un utilisateur connecté après vérification de l'actuel.
   * Toutes les sessions existantes sont révoquées ; de nouveaux jetons sont émis pour la session en cours.
   */
  async changePassword(userId: string, input: ChangePasswordInput & { ip?: string }) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('Utilisateur introuvable', ResponseCodes.AUTH_USER_NOT_FOUND);
    }

    const isValid = await bcrypt.compare(input.currentPassword, user.password);
    if (!isValid) {
      // 400 et non 401 : le client ne doit pas croire que sa session a expiré
      throw new ValidationError('Le mot de passe actuel est incorrect', [
        { field: 'currentPassword', message: 'Le mot de passe actuel est incorrect' },
      ]);
    }
    if (input.newPassword === input.currentPassword) {
      throw new ValidationError('Le nouveau mot de passe doit être différent de l’actuel', [
        { field: 'newPassword', message: 'Le nouveau mot de passe doit être différent de l’actuel' },
      ]);
    }

    const hashedPassword = await bcrypt.hash(input.newPassword, config.bcryptRounds);
    await this.userRepository.update(user.id, { password: hashedPassword });
    await this.refreshTokenRepository.deleteByUserId(user.id);

    AuditLogger.logSecurityIncident('PASSWORD_CHANGED', 'low', {
      ip: input.ip ?? 'unknown',
      userId: user.id,
      description: 'Mot de passe modifié depuis le compte',
    });

    return this.generateTokens(user.id, user.role);
  }

  private async generateTokens(userId: string, role: string) {
    // Generate access token

    const accessToken = jwt.sign({ userId, role }, config.jwt.accessTokenSecret, {
      expiresIn: config.jwt.accessTokenExpiry,
    } as any);

    // Generate refresh token

    const refreshToken = jwt.sign({ userId }, config.jwt.refreshTokenSecret, {
      expiresIn: config.jwt.refreshTokenExpiry,
    } as any);

    // Hash and store refresh token

    const hashedRefreshToken = await this.refreshTokenRepository.hashToken(refreshToken);

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await this.refreshTokenRepository.create({
      user_id: userId,
      token_hash: hashedRefreshToken,
      expires_at: expiresAt,
    });

    return {
      accessToken,
      refreshToken,
    };
  }
}
