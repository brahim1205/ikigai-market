import redisService from './redisService';
import logger from '../utils/logger';

export interface FeatureFlag {
  name: string;
  enabled: boolean;
  description?: string;
  rolloutPercentage?: number; // Pour déploiement progressif
  conditions?: {
    userId?: string;
    userRole?: string;
    environment?: string;
  };
}

export class FeatureFlagService {
  private static readonly REDIS_PREFIX = 'feature_flag:';
  private static flags: Map<string, FeatureFlag> = new Map();

  /**
   * Initialise les feature flags par défaut
   */
  static initialize() {
    const defaultFlags: FeatureFlag[] = [
      {
        name: 'new_payment_flow',
        enabled: false,
        description: 'Nouveau flux de paiement avec PayDunya amélioré',
        rolloutPercentage: 0,
      },
      {
        name: 'advanced_search',
        enabled: true,
        description: 'Recherche avancée avec filtres et tri',
      },
      {
        name: 'user_reviews',
        enabled: true,
        description: "Système d'avis utilisateurs",
      },
      {
        name: 'admin_dashboard',
        enabled: true,
        description: 'Dashboard administrateur avancé',
      },
      {
        name: 'circuit_breaker',
        enabled: true,
        description: 'Protection circuit breaker pour services externes',
      },
      {
        name: 'audit_logging',
        enabled: true,
        description: "Logging d'audit détaillé",
      },
    ];

    defaultFlags.forEach((flag) => {
      this.flags.set(flag.name, flag);
    });

    logger.info('Feature flags initialized', { count: defaultFlags.length });
  }

  /**
   * Vérifie si une feature est activée pour un utilisateur
   */
  static isEnabled(
    flagName: string,
    context?: {
      userId?: string;
      userRole?: string;
      userAgent?: string;
    }
  ): boolean {
    const flag = this.flags.get(flagName);
    if (!flag) {
      logger.warn(`Feature flag not found: ${flagName}`);
      return false;
    }

    // Vérification des conditions
    if (flag.conditions) {
      if (flag.conditions.userRole && context?.userRole !== flag.conditions.userRole) {
        return false;
      }
      if (flag.conditions.environment && process.env.NODE_ENV !== flag.conditions.environment) {
        return false;
      }
    }

    // Rollout progressif
    if (flag.rolloutPercentage !== undefined && flag.rolloutPercentage < 100) {
      if (context?.userId) {
        // Utiliser un hash simple pour déterminer si l'utilisateur est dans le rollout
        const hash = this.simpleHash(context.userId);
        const percentage = (hash % 100) + 1;
        return percentage <= flag.rolloutPercentage;
      }
      return false; // Si pas d'userId, ne pas activer pour rollout partiel
    }

    return flag.enabled;
  }

  /**
   * Active/désactive une feature flag
   */
  static async setFlag(flagName: string, enabled: boolean): Promise<void> {
    const flag = this.flags.get(flagName);
    if (flag) {
      flag.enabled = enabled;
      this.flags.set(flagName, flag);

      // Persister en Redis si disponible
      try {
        await redisService.set(`${this.REDIS_PREFIX}${flagName}`, JSON.stringify(flag));
      } catch (error) {
        logger.warn('Failed to persist feature flag to Redis', { flagName, error });
      }

      logger.info(`Feature flag ${flagName} set to ${enabled}`);
    }
  }

  /**
   * Obtient toutes les feature flags
   */
  static getAllFlags(): FeatureFlag[] {
    return Array.from(this.flags.values());
  }

  /**
   * Charge les feature flags depuis Redis (simplifié)
   */
  static async loadFromRedis(): Promise<void> {
    // Pour l'instant, on garde en mémoire
    // TODO: Implémenter le chargement depuis Redis quand la méthode keys sera disponible
    logger.info('Feature flags loaded from memory');
  }

  /**
   * Hash simple pour rollout progressif
   */
  private static simpleHash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convertir en 32 bits
    }
    return Math.abs(hash);
  }
}
