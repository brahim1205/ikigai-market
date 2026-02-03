import {
  paymentsProcessedTotal,
  revenueTotal,
  cacheHitsTotal,
  cacheMissesTotal,
  redisConnectionsActive,
  applicationErrorsTotal,
  responseTimeByEndpoint,
  databaseConnectionPoolSize,
  databaseConnectionPoolUsed,
  rateLimitExceededTotal,
  authenticationAttemptsTotal,
  averageOrderValue,
  conversionRate,
} from './metricsService';
import { redisService } from './redisService';
import { prisma } from '../prisma/client';
import logger from '../utils/logger';

export class MonitoringService {
  /**
   * Enregistre une métrique d'authentification
   */
  static recordAuthAttempt(success: boolean): void {
    authenticationAttemptsTotal.labels(success ? 'success' : 'failed').inc();
  }

  /**
   * Enregistre une métrique de paiement
   */
  static recordPayment(method: string, status: string, amount?: number): void {
    paymentsProcessedTotal.labels(method, status).inc();

    if (status === 'completed' && amount) {
      revenueTotal.labels('XOF').inc(amount);
    }
  }

  /**
   * Enregistre une métrique de cache
   */
  static recordCacheHit(cacheType: string = 'redis'): void {
    cacheHitsTotal.labels(cacheType).inc();
  }

  static recordCacheMiss(cacheType: string = 'redis'): void {
    cacheMissesTotal.labels(cacheType).inc();
  }

  /**
   * Enregistre une erreur d'application
   */
  static recordApplicationError(type: string, statusCode: number): void {
    applicationErrorsTotal.labels(type, statusCode.toString()).inc();
  }

  /**
   * Enregistre le temps de réponse par endpoint
   */
  static recordResponseTime(endpoint: string, method: string, duration: number): void {
    responseTimeByEndpoint.labels(endpoint, method).observe(duration);
  }

  /**
   * Enregistre une violation de rate limit
   */
  static recordRateLimitExceeded(endpoint: string): void {
    rateLimitExceededTotal.labels(endpoint).inc();
  }

  /**
   * Met à jour les métriques de pool de connexions DB
   */
  static async updateDatabaseMetrics(): Promise<void> {
    try {
      // Pour PostgreSQL, on peut utiliser des métriques de pool
      // Ici on simule avec des valeurs basiques
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const poolSize = 10; // À adapter selon votre configuration
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const usedConnections = await this.getActiveConnections();

      databaseConnectionPoolSize.set(poolSize);
      databaseConnectionPoolUsed.set(usedConnections);
    } catch (error) {
      logger.error('Error updating database metrics:', error);
    }
  }

  /**
   * Met à jour les métriques Redis
   */
  static async updateRedisMetrics(): Promise<void> {
    try {
      // Vérifier si Redis est connecté et compter les connexions
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const isConnected = await redisService.ping();
      redisConnectionsActive.set(isConnected ? 1 : 0);
    } catch (error) {
      logger.error('Error updating Redis metrics:', error);
      redisConnectionsActive.set(0);
    }
  }

  /**
   * Met à jour les KPIs business
   */
  static async updateBusinessKPIs(): Promise<void> {
    try {
      // Calculer le panier moyen
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const avgOrderResult = await prisma.order.aggregate({
        _avg: { total: true },
        where: { payment_status: 'completed' },
      });

      if (avgOrderResult._avg.total) {
        averageOrderValue.set(Number(avgOrderResult._avg.total));
      }

      // Calculer le taux de conversion (simplifié)
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const totalUsers = await prisma.user.count();
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const totalOrders = await prisma.order.count({
        where: { payment_status: 'completed' },
      });

      if (totalUsers > 0) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const conversion = (totalOrders / totalUsers) * 100;
        conversionRate.labels('daily').set(conversion);
      }
    } catch (error) {
      logger.error('Error updating business KPIs:', error);
    }
  }

  /**
   * Collecte toutes les métriques périodiquement
   */
  static async collectPeriodicMetrics(): Promise<void> {
    await Promise.all([
      this.updateDatabaseMetrics(),
      this.updateRedisMetrics(),
      this.updateBusinessKPIs(),
    ]);
  }

  /**
   * Obtient le nombre de connexions actives (simplifié)
   */
  private static async getActiveConnections(): Promise<number> {
    try {
      // En production, utiliser une vraie métrique de pool de connexions
      // Pour l'instant, on retourne une estimation
      return Math.floor(Math.random() * 5) + 1; // 1-5 connexions simulées
    } catch (error) {
      return 0;
    }
  }

  /**
   * Middleware pour mesurer les temps de réponse par endpoint
   */
  static responseTimeMiddleware() {
    return (req: any, res: any, next: any) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const start = Date.now();

      res.on('finish', () => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const duration = (Date.now() - start) / 1000;
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const endpoint = req.route?.path || req.path;
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const method = req.method;

        this.recordResponseTime(endpoint, method, duration);
      });

      next();
    };
  }

  /**
   * Démarre la collecte périodique des métriques
   */
  static startPeriodicCollection(intervalMs: number = 60000): void {
    // 1 minute
    setInterval(() => {
      this.collectPeriodicMetrics().catch((error) => {
        logger.error('Error in periodic metrics collection:', error);
      });
    }, intervalMs);

    logger.info(`Periodic metrics collection started (interval: ${intervalMs}ms)`);
  }
}
