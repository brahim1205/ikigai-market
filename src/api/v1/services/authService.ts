import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRepository } from '../repositories/userRepository';
import { RefreshTokenRepository } from '../repositories/refreshTokenRepository';
import { config } from '../../../core/config';
import { AuthenticationError, NotFoundError, ValidationError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import { RegisterInput, LoginInput, ForgotPasswordInput, ResetPasswordInput } from '../validators/authValidators';
import { prisma } from '../../../core/prisma/client';
import { Encryption } from '../../../core/utils/encryption';
import { AuditLogger } from '../../../core/utils/auditLogger';
import crypto from 'crypto';

// Store for verification codes (in production, use Redis or database)
const verificationCodes = new Map<string, { code: string; expiresAt: Date }>();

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

  async forgotPassword(input: ForgotPasswordInput) {
    // Find user by phone
    const user = await this.userRepository.findByPhone(input.phone);
    
    // Always return success to prevent phone enumeration
    // But only send code if user exists
    if (user) {
      // Generate 6-digit verification code
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Store code with 10 minute expiration
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
      verificationCodes.set(input.phone, { code, expiresAt });
      
      // In production, send SMS here
      // For now, log the code (remove in production)
      console.log(`[SMS] Code de vérification pour ${input.phone}: ${code}`);
      
      // Audit log
      AuditLogger.logSecurityIncident('PASSWORD_RESET_REQUESTED', 'low', {
        ip: 'unknown',
        userId: user.id,
        description: 'Demande de réinitialisation de mot de passe',
        metadata: { phone: input.phone },
      });
    }
    
    // Always return success
    return { message: 'Si un compte existe avec ce numéro, un code de vérification sera envoyé' };
  }

  async resetPassword(input: ResetPasswordInput) {
    // Find user by phone
    const user = await this.userRepository.findByPhone(input.phone);
    
    if (!user) {
      throw new ValidationError('Utilisateur non trouvé', []);
    }
    
    // Verify the code
    const storedCode = verificationCodes.get(input.phone);
    
    if (!storedCode) {
      throw new ValidationError('Code de vérification invalide ou expiré', []);
    }
    
    if (storedCode.expiresAt < new Date()) {
      verificationCodes.delete(input.phone);
      throw new ValidationError('Code de vérification expiré', []);
    }
    
    if (storedCode.code !== input.verificationCode) {
      // Increment failed attempts (in production, implement rate limiting)
      AuditLogger.logSecurityIncident('PASSWORD_RESET_INVALID_CODE', 'medium', {
        ip: 'unknown',
        userId: user.id,
        description: 'Code de vérification incorrect',
        metadata: { phone: input.phone },
      });
      throw new ValidationError('Code de vérification incorrect', []);
    }
    
    // Hash new password
    const hashedPassword = await bcrypt.hash(input.newPassword, config.bcryptRounds);
    
    // Update password using the update method
    await this.userRepository.update(user.id, { password: hashedPassword });
    
    // Delete all refresh tokens (force logout all devices)
    await this.refreshTokenRepository.deleteByUserId(user.id);
    
    // Delete used verification code
    verificationCodes.delete(input.phone);
    
    // Audit log
    AuditLogger.logSecurityIncident('PASSWORD_RESET_SUCCESS', 'low', {
      ip: 'unknown',
      userId: user.id,
      description: 'Mot de passe réinitialisé avec succès',
      metadata: { phone: input.phone },
    });
    
    return { message: 'Mot de passe réinitialisé avec succès' };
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
