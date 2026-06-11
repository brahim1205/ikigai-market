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

export const redactSensitiveUrl = (url: string): string => {
  try {
    const parsed = new URL(url, 'http://local');
    const sensitiveParams = ['token', 'access_token', 'refresh_token', 'code', 'password'];

    for (const param of sensitiveParams) {
      if (parsed.searchParams.has(param)) {
        parsed.searchParams.set(param, '[REDACTED]');
      }
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return url.replace(
      /([?&](?:token|access_token|refresh_token|code|password)=)[^&\s]*/gi,
      '$1[REDACTED]'
    );
  }
};

/**
 * Middleware pour ajouter un correlation ID à chaque requête
 */
export const correlationMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // Récupérer le correlation ID des headers ou en générer un nouveau
   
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
   
  const correlationId = req.correlationId || 'unknown';
   
  const logMessage = `[${correlationId}] ${message}`;

  console[level](logMessage);
  return logMessage;
};
