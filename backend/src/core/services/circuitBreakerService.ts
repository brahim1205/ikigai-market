import CircuitBreaker from 'opossum';
import logger from '../utils/logger';

export class CircuitBreakerService {
  private static breakers = new Map<string, CircuitBreaker>();

  /**
   * Crée ou récupère un circuit breaker pour un service
   */
  static getBreaker(
    serviceName: string,
    options: {
      timeout?: number;
      errorThresholdPercentage?: number;
      resetTimeout?: number;
      name?: string;
    } = {}
  ) {
    if (this.breakers.has(serviceName)) {
      return this.breakers.get(serviceName)!;
    }

    const defaultOptions = {
      timeout: 5000, // 5 secondes
      errorThresholdPercentage: 50, // 50% d'erreurs
      resetTimeout: 30000, // 30 secondes avant de réessayer
      name: serviceName,
    };

    const breaker = new CircuitBreaker(
      async (fn: Function, ...args: any[]) => {
        return await fn(...args);
      },
      { ...defaultOptions, ...options }
    );

    // Événements du circuit breaker
    breaker.on('open', () => {
      logger.warn(`Circuit breaker OPENED for ${serviceName}`);
    });

    breaker.on('close', () => {
      logger.info(`Circuit breaker CLOSED for ${serviceName}`);
    });

    breaker.on('halfOpen', () => {
      logger.info(`Circuit breaker HALF-OPEN for ${serviceName}`);
    });

    // Événements du circuit breaker
    breaker.on('failure', (_error: Error, _latencyMs: number) => {
      logger.error(`Circuit breaker FAILURE for ${serviceName}`);
    });

    breaker.on('success', () => {
      logger.info(`Circuit breaker SUCCESS for ${serviceName}`);
    });

    this.breakers.set(serviceName, breaker);
    return breaker;
  }

  /**
   * Exécute une fonction avec circuit breaker
   */
  static async execute<T>(
    serviceName: string,
    fn: (...args: any[]) => Promise<T>,
    options?: {
      timeout?: number;
      errorThresholdPercentage?: number;
      resetTimeout?: number;
    },
    ...args: any[]
  ): Promise<T> {
    const breaker = this.getBreaker(serviceName, options);

    return breaker.fire(fn, ...args);
  }

  /**
   * Obtient le statut de tous les circuit breakers
   */
  static getStatus() {
    const status: any = {};
    for (const [name, breaker] of this.breakers) {
      status[name] = {
        state: breaker.opened ? 'open' : breaker.halfOpen ? 'half-open' : 'closed',
        stats: breaker.stats,
      };
    }
    return status;
  }

  /**
   * Force la fermeture d'un circuit breaker
   */
  static close(serviceName: string) {
    const breaker = this.breakers.get(serviceName);
    if (breaker) {
      breaker.close();
      logger.info(`Circuit breaker manually CLOSED for ${serviceName}`);
    }
  }

  /**
   * Force l'ouverture d'un circuit breaker
   */
  static open(serviceName: string) {
    const breaker = this.breakers.get(serviceName);
    if (breaker) {
      breaker.open();
      logger.warn(`Circuit breaker manually OPENED for ${serviceName}`);
    }
  }
}
