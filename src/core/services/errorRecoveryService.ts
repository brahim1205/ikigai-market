import logger from '../utils/logger';
import notificationService from './notificationService';
import { applicationErrorsTotal } from './metricsService';

export interface RetryOptions {
  maxAttempts: number;
  baseDelay: number;
  maxDelay: number;
  backoffFactor: number;
  retryableErrors: string[];
}

export interface CircuitBreakerOptions {
  failureThreshold: number;
  recoveryTimeout: number;
  monitoringPeriod: number;
}

export class ErrorRecoveryService {
  private static instance: ErrorRecoveryService;
  private circuitBreakers: Map<string, CircuitBreakerState> = new Map();

  static getInstance(): ErrorRecoveryService {
    if (!ErrorRecoveryService.instance) {
      ErrorRecoveryService.instance = new ErrorRecoveryService();
    }
    return ErrorRecoveryService.instance;
  }

  /**
   * Exécute une opération avec retry automatique
   */
  async executeWithRetry<T>(
    operation: () => Promise<T>,
    options: Partial<RetryOptions> = {},
    context: string = 'unknown'
  ): Promise<T> {
    const config: RetryOptions = {
      maxAttempts: 3,
      baseDelay: 1000,
      maxDelay: 30000,
      backoffFactor: 2,
      retryableErrors: ['ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'ECONNREFUSED'],
      ...options,
    };

    let lastError: Error = new Error('Unknown error');

    for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
      try {
        // Vérifier le circuit breaker
        if (this.isCircuitOpen(context)) {
          throw new Error(`Circuit breaker ouvert pour ${context}`);
        }

        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const result = await operation();

        // Succès - fermer le circuit si nécessaire
        this.recordSuccess(context);
        return result;
      } catch (error: any) {
        lastError = error;
        applicationErrorsTotal.inc({ type: 'retry_attempt', status_code: '500' });

        // Classifier l'erreur
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const errorType = this.classifyError(error);

        logger.warn(`Tentative ${attempt}/${config.maxAttempts} échouée pour ${context}:`, {
          error: error.message,
          type: errorType,
          attempt,
          context,
        });

        // Enregistrer l'échec pour le circuit breaker
        this.recordFailure(context);

        // Vérifier si on peut retry
        if (
          attempt === config.maxAttempts ||
          !this.isRetryableError(error, config.retryableErrors)
        ) {
          break;
        }

        // Calculer le délai avant retry
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const delay = Math.min(
          config.baseDelay * Math.pow(config.backoffFactor, attempt - 1),
          config.maxDelay
        );

        logger.info(`Retry dans ${delay}ms pour ${context}`);
        await this.delay(delay);
      }
    }

    // Toutes les tentatives ont échoué
    applicationErrorsTotal.inc({ type: 'final_failure', status_code: '500' });

    // Envoyer une notification pour les erreurs critiques
    if (this.isCriticalError(lastError)) {
      await notificationService.sendErrorAlert(lastError, {
        context,
        attempts: config.maxAttempts,
        finalError: lastError.message,
      });
    }

    throw lastError;
  }

  /**
   * Wrap une fonction avec circuit breaker
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  createCircuitBreaker<T extends any[], R>(
    fn: (..._args: T) => Promise<R>,
    serviceName: string,
    _options: Partial<CircuitBreakerOptions> = {}
  ): (..._args: T) => Promise<R> {
    return async (...args: T): Promise<R> => {
      if (this.isCircuitOpen(serviceName)) {
        throw new Error(`Service ${serviceName} temporairement indisponible (circuit breaker)`);
      }

      try {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const result = await fn(...args);
        this.recordSuccess(serviceName);
        return result;
      } catch (error) {
        this.recordFailure(serviceName);
        throw error;
      }
    };
  }

  /**
   * Gestion des timeouts
   */
  async executeWithTimeout<T>(
    operation: () => Promise<T>,
    timeoutMs: number,
    context: string = 'unknown'
  ): Promise<T> {
    return Promise.race([
      operation(),
      new Promise<never>((_, reject) => {
        setTimeout(() => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const error = new Error(`Timeout après ${timeoutMs}ms pour ${context}`);
          error.name = 'TimeoutError';
          reject(error);
        }, timeoutMs);
      }),
    ]);
  }

  /**
   * Classification des erreurs
   */
  private classifyError(error: any): string {
    if (error.code) {
      return error.code;
    }

    if (error.name) {
      return error.name;
    }

    if (error.message) {
      // Classifier par message d'erreur
      if (error.message.includes('timeout')) return 'TIMEOUT';
      if (error.message.includes('connection')) return 'CONNECTION';
      if (error.message.includes('not found')) return 'NOT_FOUND';
      if (error.message.includes('unauthorized')) return 'AUTH';
      if (error.message.includes('forbidden')) return 'FORBIDDEN';
    }

    return 'UNKNOWN';
  }

  /**
   * Détermine si une erreur peut être retentée
   */
  private isRetryableError(error: any, retryableErrors: string[]): boolean {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const errorCode = error.code || error.name || '';

    // Erreurs réseau temporaires
    if (retryableErrors.includes(errorCode)) {
      return true;
    }

    // Erreurs HTTP 5xx
    if (error.status >= 500 && error.status < 600) {
      return true;
    }

    // Timeouts
    if (errorCode === 'TimeoutError' || error.message?.includes('timeout')) {
      return true;
    }

    return false;
  }

  /**
   * Détermine si une erreur est critique
   */
  private isCriticalError(error: any): boolean {
    // Erreurs système critiques
    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      return true;
    }

    // Erreurs de base de données critiques
    if (error.code?.startsWith('PGRST') || error.code?.startsWith('23505')) {
      return true;
    }

    return false;
  }

  /**
   * État du circuit breaker
   */
  private isCircuitOpen(serviceName: string): boolean {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const state = this.circuitBreakers.get(serviceName);
    if (!state) return false;

    if (state.status === 'open') {
      // Vérifier si on peut passer en half-open
      if (Date.now() - state.lastFailureTime >= state.recoveryTimeout) {
        state.status = 'half-open';
        state.failureCount = 0;
        return false;
      }
      return true;
    }

    return false;
  }

  /**
   * Enregistrer un succès
   */
  private recordSuccess(serviceName: string): void {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const state = this.circuitBreakers.get(serviceName);
    if (state && state.status === 'half-open') {
      state.status = 'closed';
      state.failureCount = 0;
      logger.info(`Circuit breaker fermé pour ${serviceName}`);
    }
  }

  /**
   * Enregistrer un échec
   */
  private recordFailure(serviceName: string): void {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const state = this.circuitBreakers.get(serviceName) || {
      status: 'closed' as const,
      failureCount: 0,
      lastFailureTime: 0,
      recoveryTimeout: 60000,
    };

    state.failureCount++;
    state.lastFailureTime = Date.now();

    if (state.failureCount >= 5) {
      // Seuil configurable
      state.status = 'open';
      logger.warn(`Circuit breaker ouvert pour ${serviceName} (${state.failureCount} échecs)`);
    }

    this.circuitBreakers.set(serviceName, state);
  }

  /**
   * Utilitaire de délai
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Obtenir les statistiques des circuit breakers
   */
  getCircuitBreakerStats(): Record<string, any> {
    const stats: Record<string, any> = {};

    for (const [service, state] of this.circuitBreakers.entries()) {
      stats[service] = {
        status: state.status,
        failureCount: state.failureCount,
        lastFailureTime: state.lastFailureTime,
        isOpen: state.status === 'open',
      };
    }

    return stats;
  }
}

interface CircuitBreakerState {
  status: 'closed' | 'open' | 'half-open';
  failureCount: number;
  lastFailureTime: number;
  recoveryTimeout: number;
}

// Export singleton
export const errorRecoveryService = ErrorRecoveryService.getInstance();
export default errorRecoveryService;
