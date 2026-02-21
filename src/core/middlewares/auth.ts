import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { AuthenticationError } from '../errors/AppError';
import { ResponseCodes } from '../enums/responseCodes';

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
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;
    const cookieToken = req.cookies?.accessToken;
    // Priorité au header Authorization, fallback cookie HttpOnly
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const token = bearerToken || cookieToken;

    if (!token) {
      throw new AuthenticationError('Token manquant', ResponseCodes.UNAUTHORIZED);
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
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

    if (!roles.includes(req.user.role)) {
      throw new AuthenticationError(
        'Permissions insuffisantes',
        ResponseCodes.AUTH_INSUFFICIENT_PERMISSIONS
      );
    }

    next();
  };
};
