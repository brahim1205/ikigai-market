import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import logger from '../utils/logger';
import { redactSensitiveUrl } from '../utils/correlation';

// Endpoints à exclure complètement du logging
const EXCLUDED_PATHS = [
  '/health',
  '/health/detailed',
  '/health/live',
  '/health/ready',
  '/metrics',
  '/api-docs',
  '/favicon.ico',
  '/api/v1/health',
  '/api/v1/health/detailed',
  '/api/v1/health/live',
  '/api/v1/health/ready',
  '/api/v1/payments/webhook',
  '/api/v1/orders/webhook',
  '/api/v1/auth/refresh',
  '/api/v1/auth/verify',
  '/api/v1/admin/notifications/stream',
];

// Seuil de logging (requêtes plus rapides seront ignorées)
const LOG_THRESHOLD_MS = 50;

// Vérification si un chemin doit être exclu
function shouldExcludePath(path: string): boolean {
  return EXCLUDED_PATHS.some((excluded) => {
    // Vérification exacte ou préfixe
    if (path === excluded) return true;
    // Pour les paths comme /health, /health/detailed, etc.
    if (path.startsWith(excluded + '/') || path === excluded) return true;
    return false;
  });
}

// Endpoints à logger en debug (moins prioritaire)
const DEBUG_PATHS = ['/api/v1/products', '/api/v1/categories', '/api/v1/orders/status'];

// Service de tracing distribué simplifié
export class TracingService {
  private static traces = new Map<string, TraceInfo>();

  /**
   * Middleware Express pour ajouter tracing
   */
  static tracingMiddleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      // Ignorer les endpoints de health check et metrics
      const requestPath = req.originalUrl || req.url;
      if (shouldExcludePath(requestPath)) {
        return next();
      }

      // Génère un ID de trace unique
      const traceId =
        (req.headers['x-trace-id'] as string) ||
        (req.headers['x-request-id'] as string) ||
        crypto.randomUUID();

      // Génère un ID de span
      const spanId = crypto.randomUUID().substring(0, 16);

      // Stocke les informations de trace
      const traceInfo: TraceInfo = {
        traceId,
        spanId,
        startTime: Date.now(),
        method: req.method,
        url: redactSensitiveUrl(req.url),
        userAgent: req.get('User-Agent') || 'unknown',
        ip: req.ip || req.connection.remoteAddress || 'unknown',
        userId: (req as any).user?.id,
      };

      this.traces.set(traceId, traceInfo);

      // Ajoute les headers de trace à la réponse
      res.setHeader('x-trace-id', traceId);
      res.setHeader('x-span-id', spanId);

      // Log le début de la requête (seulement si lent ou error)
      // On ne log plus Request started pour éviter le spam

      // Intercepte la fin de la réponse
      const originalEnd = res.end;
      const originalJson = res.json;
      const originalSend = res.send;

      // Patch res.json et res.send pour capturer la fin
      const endRequest = () => {
        const duration = Date.now() - traceInfo.startTime;

        // Log seulement si la requête est lente (> LOG_THRESHOLD_MS)
        // ou si c'est une erreur (status >= 400)
        const shouldLog = duration > LOG_THRESHOLD_MS || res.statusCode >= 400;

        if (shouldLog) {
          const logLevel = res.statusCode >= 500 ? 'warn' : 'info';
          logger[logLevel]('Request completed', {
            traceId,
            spanId,
            method: req.method,
            url: redactSensitiveUrl(req.url),
            statusCode: res.statusCode,
            duration: `${duration}ms`,
            userId: traceInfo.userId,
          });
        }

        // Nettoie la trace après un délai
        const cleanupTimer = setTimeout(() => {
          TracingService.traces.delete(traceId);
        }, 300000); // 5 minutes
        cleanupTimer.unref?.();
      };

      res.json = function (body: any) {
        endRequest();
        return originalJson.call(this, body);
      };

      res.send = function (body: any) {
        endRequest();
        return originalSend.call(this, body);
      };

      next();
    };
  }

  /**
   * Obtient les informations de trace actuelles
   */
  static getCurrentTrace(): TraceInfo | undefined {
    // En l'absence d'OpenTelemetry complet, on utilise une approche simplifiée
    // Dans un vrai système, on utiliserait trace.getActiveSpan()
    return undefined;
  }

  /**
   * Obtient l'ID de trace actuel depuis les headers Express
   */
  static getCurrentTraceId(req: Request): string | undefined {
    return req.headers['x-trace-id'] as string;
  }

  /**
   * Obtient l'ID de span actuel depuis les headers Express
   */
  static getCurrentSpanId(req: Request): string | undefined {
    return req.headers['x-span-id'] as string;
  }

  /**
   * Wrapper pour tracer une opération
   */
  static async traceOperation<T>(
    operationName: string,
    operation: () => Promise<T>,
    context?: { req?: Request; userId?: string; metadata?: any }
  ): Promise<T> {
    const startTime = Date.now();
    const traceId = context?.req ? this.getCurrentTraceId(context.req) : crypto.randomUUID();

    logger.debug(`Operation started: ${operationName}`, {
      traceId,
      userId: context?.userId,
      metadata: context?.metadata,
    });

    try {
      const result = await operation();
      const duration = Date.now() - startTime;

      logger.debug(`Operation completed: ${operationName}`, {
        traceId,
        duration: `${duration}ms`,
        userId: context?.userId,
      });

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;

      logger.error(`Operation failed: ${operationName}`, {
        traceId,
        duration: `${duration}ms`,
        userId: context?.userId,
        error: error instanceof Error ? error.message : String(error),
      });

      throw error;
    }
  }

  /**
   * Obtient toutes les traces actives (pour debugging)
   */
  static getActiveTraces(): TraceInfo[] {
    return Array.from(this.traces.values());
  }

  /**
   * Nettoie les anciennes traces
   */
  static cleanupOldTraces() {
    const now = Date.now();
    const maxAge = 10 * 60 * 1000; // 10 minutes

    for (const [traceId, trace] of this.traces) {
      if (now - trace.startTime > maxAge) {
        this.traces.delete(traceId);
      }
    }

    logger.debug(`Cleaned up old traces, remaining: ${this.traces.size}`);
  }
}

interface TraceInfo {
  traceId: string;
  spanId: string;
  startTime: number;
  method: string;
  url: string;
  userAgent: string;
  ip: string;
  userId?: string;
}
