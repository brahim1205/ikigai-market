import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';
import { ResponseCodes } from '../enums/responseCodes';
import { logWithCorrelation } from '../utils/correlation';
import logger from '../utils/logger';
import notificationService from '../services/notificationService';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const correlationId = req.correlationId || 'unknown';

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let statusCode = 500;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let code = ResponseCodes.INTERNAL_SERVER_ERROR;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let message = 'Internal server error';
  let errors: any[] = [];
  let logLevel: 'error' | 'warn' = 'error';

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    errors = err.errors || [];
    // Les erreurs métier sont moins critiques
    logLevel = statusCode < 500 ? 'warn' : 'error';
  } else if (err.name === 'ValidationError') {
    // Zod validation error
    statusCode = 400;
    code = ResponseCodes.VALIDATION_ERROR;
    message = 'Données invalides';
    errors =
      (err as any).issues?.map((issue: any) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })) || [];
    logLevel = 'warn';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = ResponseCodes.AUTH_INVALID_TOKEN;
    message = 'Token invalide';
    logLevel = 'warn';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = ResponseCodes.AUTH_TOKEN_EXPIRED;
    message = 'Token expiré';
    logLevel = 'warn';
  } else if ((err as any).code === 'PGRST301') {
    // Erreur Prisma connection
    statusCode = 503;
    code = ResponseCodes.INTERNAL_SERVER_ERROR;
    message = 'Service temporairement indisponible';
    logLevel = 'error';
  }

  // Logger l'erreur avec contexte structuré
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const errorContext = {
    correlationId,
    method: req.method,
    url: req.url,
    userAgent: req.get('User-Agent'),
    ip: req.ip,
    statusCode,
    errorCode: code,
    errorName: err.name,
    errorMessage: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  };

  // Log détaillé pour les erreurs 500 en développement
  if (statusCode === 500 && process.env.NODE_ENV === 'development') {
    console.error(`[${correlationId}] Error 500: ${err.message}`, {
      stack: err.stack,
      method: req.method,
      url: req.url,
      body: req.body,
      query: req.query,
      params: req.params,
      headers: req.headers,
    });
  }

  logger[logLevel]('Request error', errorContext);

  // Log avec correlation pour faciliter le debugging
  logWithCorrelation(req, `Error ${statusCode}: ${message}`, logLevel);

  // Envoyer une notification pour les erreurs critiques en production
  // Temporairement désactivé pour debug
  /*
  if (statusCode >= 500 && process.env.NODE_ENV === 'production') {
    notificationService
      .sendErrorAlert(err, {
        correlationId,
        method: req.method,
        url: req.url,
        userAgent: req.get('User-Agent'),
        ip: req.ip,
        statusCode,
        errorCode: code,
      })
      .catch((notificationError) => {
        logger.error('Failed to send error notification:', notificationError);
      });
  }
  */

  // Réponse d'erreur structurée
  const errorResponse: any = {
    success: false,
    code,
    message,
    correlationId,
    timestamp: new Date().toISOString(),
  };

  if (errors.length > 0) {
    errorResponse.errors = errors;
  }

  // En développement, ajouter plus de détails
  if (process.env.NODE_ENV === 'development') {
    errorResponse.stack = err.stack;
  }

  res.status(statusCode).json(errorResponse);
};
