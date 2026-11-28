import { Router } from 'express';
import { authenticate, authorize } from '../../../core/middlewares/auth';
import { TracingService } from '../../../core/services/tracingService';
import { MonitoringService } from '../../../core/services/monitoringService';
import { adminSettingsController } from '../controllers/adminSettingsController';

 
const router = Router();

// Toutes les routes admin nécessitent authentification + rôle admin
router.use(authenticate);
router.use(authorize('admin'));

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
