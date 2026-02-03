import { Router } from 'express';
import { prisma } from '../../../core/prisma/client';
import redisService from '../../../core/services/redisService';
import { config } from '../../../core/config';
import { RollbackService } from '../../../core/services/rollbackService';
import os from 'os';
import fs from 'fs';
import path from 'path';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const router = Router();

/**
 * @swagger
 * /api/v1/health:
 *   get:
 *     summary: Health check basique
 *     tags: [Santé]
 *     responses:
 *       200:
 *         description: Service opérationnel
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "ok"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 service:
 *                   type: string
 *                   example: "ikigai-market-backend"
 */
router.get('/health', async (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'ikigai-market-backend',
  });
});

/**
 * @swagger
 * /api/v1/health/detailed:
 *   get:
 *     summary: Health check détaillé avec vérifications des dépendances
 *     tags: [Santé]
 *     responses:
 *       200:
 *         description: État détaillé de santé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   enum: [ok, warning, error]
 *                 checks:
 *                   type: object
 *                   properties:
 *                     database:
 *                       type: boolean
 *                     redis:
 *                       type: boolean
 *                     filesystem:
 *                       type: boolean
 *                     memory:
 *                       type: boolean
 *                     timestamp:
 *                       type: string
 *                       format: date-time
 *                     service:
 *                       type: string
 *                 system:
 *                   type: object
 *                   properties:
 *                     uptime:
 *                       type: number
 *                     platform:
 *                       type: string
 *                     nodeVersion:
 *                       type: string
 *                     memory:
 *                       type: object
 *                     systemMemory:
 *                       type: object
 *                     cpu:
 *                       type: object
 *                 errors:
 *                   type: array
 *                   items:
 *                     type: string
 */
router.get('/health/detailed', async (req, res) => {
  const startTime = Date.now();
  const checks = {
    database: false,
    redis: false,
    filesystem: false,
    memory: false,
    timestamp: new Date().toISOString(),
    service: 'ikigai-market-backend',
  };

  let overallStatus = 'ok';
  const errors: string[] = [];

  // Vérification base de données
  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbTime = Date.now() - dbStart;
    checks.database = true;
    RollbackService.recordHealthCheck('database', 'healthy', dbTime);
  } catch (error) {
    overallStatus = 'error';
    errors.push('Database connection failed');
    RollbackService.recordHealthCheck('database', 'unhealthy', 0);
  }

  // Vérification Redis
  try {
    const redisStart = Date.now();
    await redisService.get('health_check');
    const redisTime = Date.now() - redisStart;
    checks.redis = true;
    RollbackService.recordHealthCheck('redis', 'healthy', redisTime);
  } catch (error) {
    overallStatus = 'error';
    errors.push('Redis connection failed');
    RollbackService.recordHealthCheck('redis', 'unhealthy', 0);
  }

  // Vérification système de fichiers
  try {
    const fsStart = Date.now();
    const logsDir = path.join(process.cwd(), 'logs');
    await fs.promises.access(logsDir, fs.constants.W_OK);
    const fsTime = Date.now() - fsStart;
    checks.filesystem = true;
    RollbackService.recordHealthCheck('filesystem', 'healthy', fsTime);
  } catch (error) {
    overallStatus = 'warning';
    errors.push('Filesystem write access failed');
    RollbackService.recordHealthCheck('filesystem', 'warning', 0);
  }

  // Vérification mémoire
  const memUsage = process.memoryUsage();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const memUsagePercent = (memUsage.heapUsed / memUsage.heapTotal) * 100;

  checks.memory = memUsagePercent < 90; // Alerte si > 90% d'utilisation
  if (!checks.memory) {
    overallStatus = 'warning';
    errors.push('High memory usage detected');
    RollbackService.recordHealthCheck('memory', 'warning', 0);
  } else {
    RollbackService.recordHealthCheck('memory', 'healthy', 0);
  }

  const responseTime = Date.now() - startTime;
  RollbackService.recordHealthCheck(
    'health_check_endpoint',
    overallStatus === 'ok' ? 'healthy' : 'unhealthy',
    responseTime
  );

  // Métriques système
  const systemInfo = {
    uptime: process.uptime(),
    platform: process.platform,
    nodeVersion: process.version,
    memory: {
      used: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
      total: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
      usagePercent: Math.round(memUsagePercent),
    },
    systemMemory: {
      total: Math.round(totalMem / 1024 / 1024 / 1024), // GB
      free: Math.round(freeMem / 1024 / 1024 / 1024), // GB
      usagePercent: Math.round(((totalMem - freeMem) / totalMem) * 100),
    },
    cpu: {
      cores: os.cpus().length,
      loadAverage: os.loadavg(),
    },
  };

  res.status(overallStatus === 'error' ? 503 : overallStatus === 'warning' ? 200 : 200).json({
    status: overallStatus,
    checks,
    system: systemInfo,
    ...(errors.length > 0 && { errors }),
  });
});

/**
 * @swagger
 * /api/v1/health/live:
 *   get:
 *     summary: Health check de liveness (Kubernetes)
 *     tags: [Santé]
 *     responses:
 *       200:
 *         description: Service vivant
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "alive"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/health/live', (req, res) => {
  res.json({
    status: 'alive',
    timestamp: new Date().toISOString(),
  });
});

/**
 * @swagger
 * /api/v1/health/ready:
 *   get:
 *     summary: Health check de readiness (Kubernetes)
 *     tags: [Santé]
 *     responses:
 *       200:
 *         description: Service prêt
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "ready"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       503:
 *         description: Service non prêt
 */
router.get('/health/ready', async (req, res) => {
  try {
    // Vérifications minimales pour readiness
    await prisma.$queryRaw`SELECT 1`;
    await redisService.get('health_check');

    res.json({
      status: 'ready',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      status: 'not ready',
      timestamp: new Date().toISOString(),
      error: 'Dependencies not available',
    });
  }
});

/**
 * @swagger
 * /api/v1/health/metrics:
 *   get:
 *     summary: Métriques Prometheus
 *     tags: [Santé]
 *     produces:
 *       - text/plain
 *     responses:
 *       200:
 *         description: Métriques au format Prometheus
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *               example: "# HELP ikigai_health_status Service health status\n# TYPE ikigai_health_status gauge\nikigai_health_status 1"
 */
router.get('/metrics', async (req, res) => {
  // Ici on pourrait exposer des métriques personnalisées
  // Pour l'instant, on retourne un format basique
  res.set('Content-Type', 'text/plain');
  res.send(`# HELP ikigai_health_status Service health status
# TYPE ikigai_health_status gauge
ikigai_health_status 1
`);
});

export default router;
