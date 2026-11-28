import { exec } from 'child_process';
import { promisify } from 'util';
import logger from '../utils/logger';
import fs from 'fs';
import path from 'path';

const execAsync = promisify(exec);

export interface DeploymentInfo {
  version: string;
  timestamp: Date;
  commitHash: string;
  healthChecks: HealthCheckResult[];
}

export interface HealthCheckResult {
  name: string;
  status: 'healthy' | 'unhealthy' | 'warning';
  responseTime: number;
  timestamp: Date;
}

export class RollbackService {
  private static readonly DEPLOYMENT_LOG_FILE = path.join(process.cwd(), 'logs', 'deployments.log');
  private static readonly MAX_ROLLBACK_ATTEMPTS = 3;
  private static currentDeployment: DeploymentInfo | null = null;
  private static rollbackAttempts = 0;

  /**
   * Enregistre un nouveau déploiement
   */
  static recordDeployment(version: string, commitHash: string): void {
    this.currentDeployment = {
      version,
      timestamp: new Date(),
      commitHash,
      healthChecks: [],
    };

    // Sauvegarde dans le fichier log
    this.saveDeploymentLog();

    logger.info('New deployment recorded', {
      version,
      commitHash,
      timestamp: this.currentDeployment.timestamp,
    });
  }

  /**
   * Enregistre un health check pour le déploiement actuel
   */
  static recordHealthCheck(
    name: string,
    status: 'healthy' | 'unhealthy' | 'warning',
    responseTime: number
  ): void {
    if (!this.currentDeployment) {
      logger.warn('No active deployment to record health check for');
      return;
    }

    const healthCheck: HealthCheckResult = {
      name,
      status,
      responseTime,
      timestamp: new Date(),
    };

    this.currentDeployment.healthChecks.push(healthCheck);

    // Vérifie si rollback nécessaire
    this.checkRollbackConditions();

    logger.debug('Health check recorded', {
      deployment: this.currentDeployment.version,
      check: name,
      status,
      responseTime,
    });
  }

  /**
   * Vérifie si un rollback est nécessaire
   */
  private static checkRollbackConditions(): void {
    if (!this.currentDeployment) return;

    const recentChecks = this.currentDeployment.healthChecks
      .filter((check) => Date.now() - check.timestamp.getTime() < 5 * 60 * 1000) // Dernières 5 minutes
      .slice(-10); // Derniers 10 checks

    if (recentChecks.length < 5) return; // Pas assez de données

    const unhealthyCount = recentChecks.filter((check) => check.status === 'unhealthy').length;
    const unhealthyPercentage = (unhealthyCount / recentChecks.length) * 100;

    const averageResponseTime =
      recentChecks.reduce((sum, check) => sum + check.responseTime, 0) / recentChecks.length;

    // Conditions de rollback
    const shouldRollback =
      unhealthyPercentage > 50 || // Plus de 50% des checks unhealthy
      averageResponseTime > 10000 || // Temps de réponse moyen > 10s
      (unhealthyPercentage > 30 && this.rollbackAttempts < this.MAX_ROLLBACK_ATTEMPTS); // 30% unhealthy et tentatives restantes

    if (shouldRollback) {
      logger.warn('Rollback conditions met, initiating rollback', {
        unhealthyPercentage,
        averageResponseTime,
        attempts: this.rollbackAttempts,
      });

      this.initiateRollback();
    }
  }

  /**
   * Initie un rollback automatique
   */
  private static async initiateRollback(): Promise<void> {
    if (this.rollbackAttempts >= this.MAX_ROLLBACK_ATTEMPTS) {
      logger.error('Maximum rollback attempts reached, manual intervention required');
      this.alertAdministrators('Maximum rollback attempts reached');
      return;
    }

    this.rollbackAttempts++;

    try {
      logger.info('Starting automatic rollback', {
        attempt: this.rollbackAttempts,
        maxAttempts: this.MAX_ROLLBACK_ATTEMPTS,
      });

      // Arrête le service actuel
      await this.stopService();

      // Restore la version précédente
      await this.restorePreviousVersion();

      // Redémarre le service
      await this.startService();

      // Vérifie que le rollback a réussi
      const rollbackSuccessful = await this.verifyRollback();

      if (rollbackSuccessful) {
        logger.info('Rollback completed successfully');
        this.alertAdministrators('Rollback completed successfully');
        this.rollbackAttempts = 0; // Reset attempts on success
      } else {
        logger.error('Rollback verification failed, retrying...');
        // Retry après un délai
        setTimeout(() => this.initiateRollback(), 30000);
      }
    } catch (error) {
      logger.error('Rollback failed', { error, attempt: this.rollbackAttempts });
      this.alertAdministrators(`Rollback attempt ${this.rollbackAttempts} failed`);

      // Retry après un délai plus long
      setTimeout(() => this.initiateRollback(), 60000);
    }
  }

  /**
   * Arrête le service actuel
   */
  private static async stopService(): Promise<void> {
    try {
      if (process.env.NODE_ENV === 'production') {
        await execAsync('docker-compose -f docker-compose.prod.yml down');
      } else {
        await execAsync('pkill -f "node.*server.ts"');
      }
      logger.info('Service stopped for rollback');
    } catch (error) {
      logger.error('Failed to stop service', { error });
      throw error;
    }
  }

  /**
   * Restore la version précédente
   */
  private static async restorePreviousVersion(): Promise<void> {
    try {
      // En production, utiliser git pour revenir à la version précédente
      if (process.env.NODE_ENV === 'production') {
        await execAsync('git reset --hard HEAD~1');
        await execAsync('npm install --production');
      } else {
        // En développement, restaurer depuis backup
        await execAsync('./scripts/restore.sh');
      }
      logger.info('Previous version restored');
    } catch (error) {
      logger.error('Failed to restore previous version', { error });
      throw error;
    }
  }

  /**
   * Redémarre le service
   */
  private static async startService(): Promise<void> {
    try {
      if (process.env.NODE_ENV === 'production') {
        await execAsync('docker-compose -f docker-compose.prod.yml up -d');
      } else {
        await execAsync('npm run dev');
      }
      logger.info('Service restarted after rollback');
    } catch (error) {
      logger.error('Failed to restart service', { error });
      throw error;
    }
  }

  /**
   * Vérifie que le rollback a réussi
   */
  private static async verifyRollback(): Promise<boolean> {
    // Attend que le service soit prêt
    await new Promise((resolve) => setTimeout(resolve, 10000));

    try {
      // Fait quelques health checks
      const checks = [];
      for (let i = 0; i < 3; i++) {
        const response = await fetch(
          `${process.env.HEALTH_CHECK_URL || 'http://localhost:3001'}/api/v1/health`
        );
        checks.push(response.ok);
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }

      const successRate = checks.filter(Boolean).length / checks.length;
      return successRate >= 0.8; // 80% de succès minimum
    } catch (error) {
      logger.error('Rollback verification failed', { error });
      return false;
    }
  }

  /**
   * Alerte les administrateurs
   */
  private static alertAdministrators(message: string): void {
    logger.error(`ADMIN ALERT: ${message}`, {
      deployment: this.currentDeployment,
      attempts: this.rollbackAttempts,
    });

    // Ici on pourrait envoyer des emails, Slack, etc.
    // TODO: Intégrer un système de notification
  }

  /**
   * Sauvegarde le log de déploiement
   */
  private static saveDeploymentLog(): void {
    try {
      const logEntry =
        JSON.stringify({
          ...this.currentDeployment,
          rollbackAttempts: this.rollbackAttempts,
        }) + '\n';

      fs.appendFileSync(this.DEPLOYMENT_LOG_FILE, logEntry);
    } catch (error) {
      logger.error('Failed to save deployment log', { error });
    }
  }

  /**
   * Obtient l'historique des déploiements
   */
  static getDeploymentHistory(): DeploymentInfo[] {
    try {
      if (!fs.existsSync(this.DEPLOYMENT_LOG_FILE)) {
        return [];
      }

      const content = fs.readFileSync(this.DEPLOYMENT_LOG_FILE, 'utf-8');
      const lines = content.trim().split('\n');

      return lines
        .map((line) => {
          try {
            return JSON.parse(line);
          } catch {
            return null;
          }
        })
        .filter(Boolean)
        .slice(-10); // Derniers 10 déploiements
    } catch (error) {
      logger.error('Failed to read deployment history', { error });
      return [];
    }
  }

  /**
   * Obtient le statut actuel du rollback
   */
  static getRollbackStatus() {
    return {
      currentDeployment: this.currentDeployment,
      rollbackAttempts: this.rollbackAttempts,
      maxAttempts: this.MAX_ROLLBACK_ATTEMPTS,
      deploymentHistory: this.getDeploymentHistory(),
    };
  }
}
