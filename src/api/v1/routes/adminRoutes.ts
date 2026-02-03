import { Router } from 'express';
import { authenticate, authorize } from '../../../core/middlewares/auth';
import { FeatureFlagService } from '../../../core/services/featureFlagService';
import { CircuitBreakerService } from '../../../core/services/circuitBreakerService';
import { TracingService } from '../../../core/services/tracingService';
import { MonitoringService } from '../../../core/services/monitoringService';
import { adminSettingsController } from '../controllers/adminSettingsController';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const router = Router();

// Toutes les routes admin nécessitent authentification + rôle admin
router.use(authenticate);
router.use(authorize('admin'));

/**
 * @swagger
 * /api/v1/admin/feature-flags:
 *   get:
 *     summary: Récupérer toutes les feature flags (Admin)
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des feature flags
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   additionalProperties:
 *                     type: boolean
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/feature-flags', (req, res) => {
  try {
    const flags = FeatureFlagService.getAllFlags();
    res.json({
      success: true,
      data: flags,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des feature flags',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * @swagger
 * /api/v1/admin/feature-flags/{flagName}:
 *   put:
 *     summary: Activer/désactiver une feature flag (Admin)
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: flagName
 *         required: true
 *         schema:
 *           type: string
 *         description: Nom de la feature flag
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - enabled
 *             properties:
 *               enabled:
 *                 type: boolean
 *                 description: État de la feature flag
 *     responses:
 *       200:
 *         description: Feature flag modifiée
 *       400:
 *         description: Données invalides
 */
router.put('/feature-flags/:flagName', async (req, res) => {
  try {
    const { flagName } = req.params;
    const { enabled } = req.body;

    if (typeof enabled !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'Le champ "enabled" doit être un booléen',
      });
    }

    await FeatureFlagService.setFlag(flagName, enabled);

    res.json({
      success: true,
      message: `Feature flag "${flagName}" ${enabled ? 'activée' : 'désactivée'}`,
      data: { flagName, enabled },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification de la feature flag',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * @swagger
 * /api/v1/admin/circuit-breakers:
 *   get:
 *     summary: État de tous les circuit breakers (Admin)
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: État des circuit breakers
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   additionalProperties:
 *                     type: object
 *                     properties:
 *                       state:
 *                         type: string
 *                         enum: [CLOSED, OPEN, HALF_OPEN]
 *                       failures:
 *                         type: integer
 *                       lastFailureTime:
 *                         type: string
 *                         format: date-time
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/circuit-breakers', (req, res) => {
  try {
    const status = CircuitBreakerService.getStatus();
    res.json({
      success: true,
      data: status,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du statut des circuit breakers',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * @swagger
 * /api/v1/admin/circuit-breakers/{serviceName}/close:
 *   post:
 *     summary: Forcer la fermeture d'un circuit breaker (Admin)
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: serviceName
 *         required: true
 *         schema:
 *           type: string
 *         description: Nom du service
 *     responses:
 *       200:
 *         description: Circuit breaker fermé
 */
router.post('/circuit-breakers/:serviceName/close', (req, res) => {
  try {
    const { serviceName } = req.params;
    CircuitBreakerService.close(serviceName);

    res.json({
      success: true,
      message: `Circuit breaker "${serviceName}" fermé manuellement`,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la fermeture du circuit breaker',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * @swagger
 * /api/v1/admin/circuit-breakers/{serviceName}/open:
 *   post:
 *     summary: Forcer l'ouverture d'un circuit breaker (Admin)
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: serviceName
 *         required: true
 *         schema:
 *           type: string
 *         description: Nom du service
 *     responses:
 *       200:
 *         description: Circuit breaker ouvert
 */
router.post('/circuit-breakers/:serviceName/open', (req, res) => {
  try {
    const { serviceName } = req.params;
    CircuitBreakerService.open(serviceName);

    res.json({
      success: true,
      message: `Circuit breaker "${serviceName}" ouvert manuellement`,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'ouverture du circuit breaker",
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * @swagger
 * /api/v1/admin/traces:
 *   get:
 *     summary: Liste des traces actives (Admin)
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des traces actives
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                 count:
 *                   type: integer
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/traces', (req, res) => {
  try {
    const traces = TracingService.getActiveTraces();
    res.json({
      success: true,
      data: traces,
      count: traces.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des traces',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * @swagger
 * /api/v1/admin/traces/cleanup:
 *   post:
 *     summary: Nettoyer les anciennes traces (Admin)
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Traces nettoyées
 */
router.post('/traces/cleanup', (req, res) => {
  try {
    TracingService.cleanupOldTraces();
    res.json({
      success: true,
      message: 'Nettoyage des traces effectué',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors du nettoyage des traces',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * @swagger
 * /api/v1/admin/metrics/business:
 *   get:
 *     summary: Métriques business (Admin)
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Métriques business
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     activeUsers:
 *                       type: integer
 *                     totalOrders:
 *                       type: integer
 *                     revenue:
 *                       type: number
 *                     conversionRate:
 *                       type: number
 *                     averageOrderValue:
 *                       type: number
 *                     systemHealth:
 *                       type: object
 *                       properties:
 *                         uptime:
 *                           type: number
 *                         memoryUsage:
 *                           type: object
 *                         cpuUsage:
 *                           type: object
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/metrics/business', (req, res) => {
  try {
    // Métriques business (à étendre selon les besoins)
    const businessMetrics = {
      activeUsers: 0, // TODO: Implémenter comptage utilisateurs actifs
      totalOrders: 0, // TODO: Implémenter comptage total commandes
      revenue: 0, // TODO: Implémenter calcul revenu total
      conversionRate: 0, // TODO: Implémenter taux de conversion
      averageOrderValue: 0, // TODO: Implémenter valeur moyenne commande
      systemHealth: {
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage(),
        cpuUsage: process.cpuUsage(),
      },
    };

    res.json({
      success: true,
      data: businessMetrics,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des métriques business',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * @swagger
 * /api/v1/admin/system/status:
 *   get:
 *     summary: Statut général du système (Admin)
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Statut du système
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     version:
 *                       type: string
 *                     environment:
 *                       type: string
 *                     uptime:
 *                       type: number
 *                     memory:
 *                       type: object
 *                     cpu:
 *                       type: object
 *                     platform:
 *                       type: string
 *                     nodeVersion:
 *                       type: string
 *                     featureFlags:
 *                       type: object
 *                     circuitBreakers:
 *                       type: object
 *                     activeTraces:
 *                       type: integer
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/system/status', (req, res) => {
  try {
    const systemStatus = {
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      cpu: process.cpuUsage(),
      platform: process.platform,
      nodeVersion: process.version,
      featureFlags: FeatureFlagService.getAllFlags(),
      circuitBreakers: CircuitBreakerService.getStatus(),
      activeTraces: TracingService.getActiveTraces().length,
    };

    res.json({
      success: true,
      data: systemStatus,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du statut système',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Note: Les routes des paramètres admin sont définies dans adminSettingsRoutes.ts
// Elles sont automatiquement importées via l'app principale

export default router;
