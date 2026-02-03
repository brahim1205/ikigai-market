import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRepository } from '../repositories/userRepository';
import { RefreshTokenRepository } from '../repositories/refreshTokenRepository';
import { config } from '../../../core/config';
import { AuthenticationError, NotFoundError, ValidationError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import { RegisterInput, LoginInput } from '../validators/authValidators';
import { prisma } from '../../../core/prisma/client';
import { Encryption } from '../../../core/utils/encryption';
import { AuditLogger } from '../../../core/utils/auditLogger';

export class AuthService {
  private userRepository = new UserRepository();
  private refreshTokenRepository = new RefreshTokenRepository();

  async register(input: RegisterInput, req?: any) {
    // Check if user already exists
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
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
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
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
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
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
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const user = await this.userRepository.create(userData);

    // Generate tokens
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const tokens = await this.generateTokens(user.id, user.role);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const fullName = user.full_name || '';
    const [firstName, ...lastNameParts] = fullName.split(' ');
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const lastName = lastNameParts.join(' ');

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const roleMap = {
      client: 'USER',
      admin: 'ADMIN',
    } as const;

    return {
      user: {
        id: user.id,
        phone: user.phone,
        firstName,
        lastName,
        email: user.email,
        role: roleMap[user.role as keyof typeof roleMap] || 'USER',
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
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const isValidPassword = await bcrypt.compare(input.password, user.password);
    if (!isValidPassword) {
      throw new AuthenticationError(
        'Téléphone, email ou mot de passe incorrect',
        ResponseCodes.AUTH_INVALID_CREDENTIALS
      );
    }

    // Generate tokens
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const tokens = await this.generateTokens(user.id, user.role);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const fullName = user.full_name || '';
    const [firstName, ...lastNameParts] = fullName.split(' ');
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const lastName = lastNameParts.join(' ');

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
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
        role: roleMap[user.role as keyof typeof roleMap] || 'USER',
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

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const userId = decoded.userId;

    // Get user
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('Utilisateur non trouvé', ResponseCodes.AUTH_USER_NOT_FOUND);
    }

    // Find valid refresh tokens for this user
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const storedTokens = await prisma.refreshToken.findMany({
      where: {
        user_id: userId,
        expires_at: {
          gt: new Date(),
        },
      },
    });

    // Check if any stored token matches
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    let validToken = null;
    for (const token of storedTokens) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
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
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const tokens = await this.generateTokens(user.id, user.role);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const fullName = user.full_name || '';
    const [firstName, ...lastNameParts] = fullName.split(' ');
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const lastName = lastNameParts.join(' ');

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const roleMap = {
      client: 'USER',
      admin: 'ADMIN',
    } as const;

    return {
      user: {
        id: user.id,
        phone: user.phone,
        firstName,
        lastName,
        email: user.email,
        role: roleMap[user.role as keyof typeof roleMap] || 'USER',
      },
      tokens,
    };
  }

  async logout(userId: string) {
    // Delete all refresh tokens for user
    await this.refreshTokenRepository.deleteByUserId(userId);
  }

  private async generateTokens(userId: string, role: string) {
    // Generate access token
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const accessToken = jwt.sign({ userId, role }, config.jwt.accessTokenSecret, {
      expiresIn: config.jwt.accessTokenExpiry,
    } as any);

    // Generate refresh token
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const refreshToken = jwt.sign({ userId }, config.jwt.refreshTokenSecret, {
      expiresIn: config.jwt.refreshTokenExpiry,
    } as any);

    // Hash and store refresh token
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const hashedRefreshToken = await this.refreshTokenRepository.hashToken(refreshToken);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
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
