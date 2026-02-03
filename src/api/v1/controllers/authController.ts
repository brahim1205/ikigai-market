import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import { ValidationError } from '../../../core/errors/AppError';

export class AuthController {
  private authService = new AuthService();

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.authService.register(req.body);

      // Set refresh token as httpOnly cookie
      // Note: SameSite=None requires Secure=true (HTTPS only)
      res.cookie('refreshToken', result.tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        domain: process.env.NODE_ENV === 'production' ? '.onrender.com' : undefined,
      });

      // Remove refreshToken from response data
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const tokens = { accessToken: result.tokens.accessToken };

      res.status(201).json({
        success: true,
        code: ResponseCodes.AUTH_REGISTER_SUCCESS,
        message: 'Inscription réussie',
        data: {
          user: result.user,
          access_token: result.tokens.accessToken,
          refresh_token: result.tokens.refreshToken,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.authService.login(req.body);

      // Set refresh token as httpOnly cookie
      // Note: SameSite=None requires Secure=true (HTTPS only)
      res.cookie('refreshToken', result.tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        domain: process.env.NODE_ENV === 'production' ? '.onrender.com' : undefined,
      });

      // Remove refreshToken from response data
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const tokens = { accessToken: result.tokens.accessToken };

      res.json({
        success: true,
        code: ResponseCodes.AUTH_LOGIN_SUCCESS,
        message: 'Connexion réussie',
        data: {
          user: result.user,
          access_token: result.tokens.accessToken,
          refresh_token: result.tokens.refreshToken,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  refreshToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const refreshToken = req.cookies.refreshToken;
      if (!refreshToken) {
        throw new ValidationError('Refresh token manquant', []);
      }

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const result = await this.authService.refreshToken(refreshToken);

      // Set new refresh token as httpOnly cookie
      res.cookie('refreshToken', result.tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'none', // Required for cross-origin cookies
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        domain: process.env.NODE_ENV === 'production' ? '.onrender.com' : undefined,
      });

      // Remove refreshToken from response data
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const tokens = { accessToken: result.tokens.accessToken };

      res.json({
        success: true,
        code: ResponseCodes.AUTH_REFRESH_SUCCESS,
        message: 'Token rafraîchi avec succès',
        data: {
          user: result.user,
          access_token: result.tokens.accessToken,
          refresh_token: result.tokens.refreshToken,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user?.id) {
        throw new ValidationError('Utilisateur non authentifié', []);
      }

      await this.authService.logout(req.user.id);

      // Clear refresh token cookie
      res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        domain: process.env.NODE_ENV === 'production' ? '.onrender.com' : undefined,
      });

      res.json({
        success: true,
        code: ResponseCodes.AUTH_LOGOUT_SUCCESS,
        message: 'Déconnexion réussie',
      });
    } catch (error) {
      next(error);
    }
  };
}
