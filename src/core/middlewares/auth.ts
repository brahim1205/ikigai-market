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
    const queryToken = req.query?.token as string | undefined;
    // Priorité au header Authorization, puis query param, puis cookie
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const token = bearerToken || queryToken || cookieToken;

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
