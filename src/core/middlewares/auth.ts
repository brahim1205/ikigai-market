import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { AuthenticationError } from '../errors/AppError';
import { ResponseCodes } from '../enums/responseCodes';
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME, verifyCSRFToken } from './csrf';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: string;
      };
    }
  }
}

export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  try {
     
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;
    const cookieToken = req.cookies?.accessToken;
    // Priorité au header Authorization, puis cookie. Les tokens en query string
    // finissent souvent dans les logs, l'historique et les Referer.
    if (req.query?.token) {
      throw new AuthenticationError('Token en query string non autorisé', ResponseCodes.UNAUTHORIZED);
    }

    const token = bearerToken || cookieToken;

    if (!token) {
      throw new AuthenticationError('Token manquant', ResponseCodes.UNAUTHORIZED);
    }

    if (!bearerToken && cookieToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      const cookieCSRFToken = req.cookies?.[CSRF_COOKIE_NAME];
      const headerCSRFToken = req.headers[CSRF_HEADER_NAME] as string | undefined;

      if (!cookieCSRFToken || !headerCSRFToken || !verifyCSRFToken(cookieCSRFToken, headerCSRFToken)) {
        res.status(403).json({
          success: false,
          message: 'Token CSRF invalide ou manquant',
          code: 'CSRF_INVALID_TOKEN',
        });
        return;
      }
    }

     
    const decoded = jwt.verify(token, config.jwt.accessTokenSecret) as any;
    req.user = {
      id: decoded.userId,
      role: decoded.role,
    };

    next();
  } catch (error) {
    next(error);
  }
};

export const authorize = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AuthenticationError('Utilisateur non authentifié', ResponseCodes.UNAUTHORIZED);
    }

    // Normaliser le rôle de l'utilisateur en minuscule pour la comparaison
    const userRole = req.user.role.toLowerCase();
    const normalizedRoles = roles.map((role) => role.toLowerCase());

    if (!normalizedRoles.includes(userRole)) {
      throw new AuthenticationError(
        'Permissions insuffisantes',
        ResponseCodes.AUTH_INSUFFICIENT_PERMISSIONS
      );
    }

    next();
  };
};
