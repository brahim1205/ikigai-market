import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import { ValidationError } from '../../../core/errors/AppError';
import type { CookieOptions } from 'express';
import { ForgotPasswordInput, ResetPasswordInput } from '../validators/authValidators';

export class AuthController {
  private authService = new AuthService();

  private getCookieDomain(): string | undefined {
    if (process.env.NODE_ENV !== 'production') {
      return undefined;
    }

    const configuredDomain = process.env.COOKIE_DOMAIN?.trim();
    if (configuredDomain) {
      return configuredDomain;
    }

    return undefined;
  }

  private getRefreshCookieOptions(): CookieOptions {
    const isProduction = process.env.NODE_ENV === 'production';

    return {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      domain: this.getCookieDomain(),
    };
  }

  private getAccessCookieOptions(): CookieOptions {
    const isProduction = process.env.NODE_ENV === 'production';

    return {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 15 * 60 * 1000, // 15 minutes
      domain: this.getCookieDomain(),
    };
  }

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
       
      const result = await this.authService.register(req.body);

      // Set refresh token as httpOnly cookie
      res.cookie('refreshToken', result.tokens.refreshToken, this.getRefreshCookieOptions());
      // Set access token as httpOnly cookie (utile pour SSE sans token URL)
      res.cookie('accessToken', result.tokens.accessToken, this.getAccessCookieOptions());

      res.status(201).json({
        success: true,
        code: ResponseCodes.AUTH_REGISTER_SUCCESS,
        message: 'Inscription réussie',
        data: {
          user: result.user,
          access_token: result.tokens.accessToken,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
       
      const result = await this.authService.login(req.body);

      // Set refresh token as httpOnly cookie
      res.cookie('refreshToken', result.tokens.refreshToken, this.getRefreshCookieOptions());
      // Set access token as httpOnly cookie (utile pour SSE sans token URL)
      res.cookie('accessToken', result.tokens.accessToken, this.getAccessCookieOptions());

      // Return only the short-lived access token. The refresh token stays in an httpOnly cookie.
      res.json({
        success: true,
        code: ResponseCodes.AUTH_LOGIN_SUCCESS,
        message: 'Connexion réussie',
        data: {
          user: result.user,
          access_token: result.tokens.accessToken,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  changePassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user?.id) {
        throw new ValidationError('Utilisateur non authentifié', []);
      }
      const tokens = await this.authService.changePassword(req.user.id, {
        ...req.body,
        ip: req.ip || req.socket?.remoteAddress || 'unknown',
      });

      // Nouvelle session pour cet appareil, les autres sont déconnectés
      res.cookie('refreshToken', tokens.refreshToken, this.getRefreshCookieOptions());
      res.cookie('accessToken', tokens.accessToken, this.getAccessCookieOptions());
      res.json({
        success: true,
        message: 'Mot de passe modifié',
        data: { access_token: tokens.accessToken },
      });
    } catch (error) {
      next(error);
    }
  };

  refreshToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Accepter refreshToken depuis les cookies OU depuis le body
      let refreshToken = req.cookies.refreshToken;
      if (!refreshToken && req.body?.refreshToken) {
        refreshToken = req.body.refreshToken;
      }
      if (!refreshToken) {
        throw new ValidationError('Refresh token manquant', []);
      }

       
      const result = await this.authService.refreshToken(refreshToken);

      // Set new refresh token as httpOnly cookie
      res.cookie('refreshToken', result.tokens.refreshToken, this.getRefreshCookieOptions());
      // Rotate access token cookie
      res.cookie('accessToken', result.tokens.accessToken, this.getAccessCookieOptions());

      // Return only the short-lived access token. The refresh token stays in an httpOnly cookie.
      res.json({
        success: true,
        code: ResponseCodes.AUTH_REFRESH_SUCCESS,
        message: 'Token rafraîchi avec succès',
        data: {
          user: result.user,
          access_token: result.tokens.accessToken,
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
      res.clearCookie('refreshToken', this.getRefreshCookieOptions());
      // Clear access token cookie
      res.clearCookie('accessToken', this.getAccessCookieOptions());

      res.json({
        success: true,
        code: ResponseCodes.AUTH_LOGOUT_SUCCESS,
        message: 'Déconnexion réussie',
      });
    } catch (error) {
      next(error);
    }
  };

  forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = req.body as ForgotPasswordInput;
      // Ajouter l'IP du client pour l'audit
      const inputWithIp = {
        ...input,
        ip: req.ip || req.socket?.remoteAddress || 'unknown',
      };
      await this.authService.forgotPassword(inputWithIp);

      // Always return success to prevent phone enumeration
      res.json({
        success: true,
        code: ResponseCodes.AUTH_PASSWORD_RESET_SENT,
        message: 'Si un compte existe avec ce numéro, un code de vérification sera envoyé',
      });
    } catch (error) {
      next(error);
    }
  };

  resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = req.body as ResetPasswordInput;
      // Ajouter l'IP du client pour l'audit
      const inputWithIp = {
        ...input,
        ip: req.ip || req.socket?.remoteAddress || 'unknown',
      };
      await this.authService.resetPassword(inputWithIp);

      res.json({
        success: true,
        code: ResponseCodes.AUTH_PASSWORD_RESET_SUCCESS,
        message: 'Mot de passe réinitialisé avec succès',
      });
    } catch (error) {
      next(error);
    }
  };
}
