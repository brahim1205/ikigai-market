import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';

declare global {
  namespace Express {
    interface Request {
      correlationId: string;
    }
  }
}

/**
 * Génère un ID de corrélation unique
 */
export const generateCorrelationId = (): string => {
  return crypto.randomUUID();
};

/**
 * Middleware pour ajouter un correlation ID à chaque requête
 */
export const correlationMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // Récupérer le correlation ID des headers ou en générer un nouveau
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const correlationId = (req.headers['x-correlation-id'] as string) || generateCorrelationId();

  // Ajouter à la requête
  req.correlationId = correlationId;

  // Ajouter aux headers de réponse
  res.set('x-correlation-id', correlationId);

  next();
};

/**
 * Fonction utilitaire pour logger avec correlation ID
 */
export const logWithCorrelation = (
  req: Request,
  message: string,
  level: 'info' | 'warn' | 'error' = 'info'
) => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const correlationId = req.correlationId || 'unknown';
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const logMessage = `[${correlationId}] ${message}`;

  console[level](logMessage);
  return logMessage;
};
