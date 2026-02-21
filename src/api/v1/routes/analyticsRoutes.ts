import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { authenticate, authorize } from '../../../core/middlewares/auth';
import { prisma } from '../../../core/prisma/client';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const router = Router();

// Middleware d'authentification + autorisation admin requis pour toutes les routes d'analyse
router.use(authenticate);
router.use(authorize('admin'));

type SupportedPeriod = '7d' | '30d' | '3m' | '12m';

function parseDate(value?: unknown): Date | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function endOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

function resolveDateRange(query: Record<string, unknown>) {
  const now = new Date();
  const parsedStart = parseDate(query.start_date);
  const parsedEnd = parseDate(query.end_date);

  if (parsedStart || parsedEnd) {
    return {
      startDate: parsedStart ?? new Date(0),
      endDate: parsedEnd ? endOfDay(parsedEnd) : now,
    };
  }

  const period = (query.period as SupportedPeriod) || '7d';
  const startDate = new Date(now);

  switch (period) {
    case '30d':
      startDate.setDate(startDate.getDate() - 30);
      break;
    case '3m':
      startDate.setMonth(startDate.getMonth() - 3);
      break;
    case '12m':
      startDate.setMonth(startDate.getMonth() - 12);
      break;
    case '7d':
    default:
      startDate.setDate(startDate.getDate() - 7);
      break;
  }

  return { startDate, endDate: now };
}

function buildOrderDateFilter(query: Record<string, unknown>): Prisma.OrderWhereInput {
  const { startDate, endDate } = resolveDateRange(query);
  return {
    created_at: {
      gte: startDate,
      lte: endDate,
    },
  };
}

function toSafeNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (value && typeof value === 'object' && 'toString' in value) {
    return Number((value as { toString: () => string }).toString()) || 0;
  }
  return Number(value) || 0;
}

async function getTopProducts(orderWhere: Prisma.OrderWhereInput) {
  const orderItems = await prisma.orderItem.findMany({
    where: {
      order: {
        ...orderWhere,
        payment_status: 'completed',
      },
    },
    select: {
      product_id: true,
      product_name: true,
      quantity: true,
      total: true,
    },
  });

  const byProduct = new Map<number, { id: number; name: string; sales: number; revenue: number }>();

  for (const item of orderItems) {
    const current = byProduct.get(item.product_id) ?? {
      id: item.product_id,
      name: item.product_name,
      sales: 0,
      revenue: 0,
    };
    current.sales += item.quantity;
    current.revenue += toSafeNumber(item.total);
    byProduct.set(item.product_id, current);
  }

  return [...byProduct.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);
}

async function getSalesByPeriod(orderWhere: Prisma.OrderWhereInput) {
  const orders = await prisma.order.findMany({
    where: orderWhere,
    select: {
      created_at: true,
      total: true,
      payment_status: true,
    },
    orderBy: { created_at: 'asc' },
  });

  const byDay = new Map<string, { date: string; revenue: number; orders: number }>();

  for (const order of orders) {
    const dateKey = order.created_at.toISOString().slice(0, 10);
    const current = byDay.get(dateKey) ?? { date: dateKey, revenue: 0, orders: 0 };

    current.orders += 1;
    if (order.payment_status === 'completed') {
      current.revenue += toSafeNumber(order.total);
    }

    byDay.set(dateKey, current);
  }

  return [...byDay.values()];
}

async function getCategoryStats(orderWhere: Prisma.OrderWhereInput) {
  const orderItems = await prisma.orderItem.findMany({
    where: {
      order: {
        ...orderWhere,
        payment_status: 'completed',
      },
    },
    select: {
      total: true,
      product: {
        select: {
          category: {
            select: { name: true },
          },
        },
      },
    },
  });

  const totals = new Map<string, number>();
  for (const item of orderItems) {
    const categoryName = item.product.category?.name || 'Sans catégorie';
    totals.set(categoryName, (totals.get(categoryName) || 0) + toSafeNumber(item.total));
  }

  const totalRevenue = [...totals.values()].reduce((sum, value) => sum + value, 0);
  if (totalRevenue <= 0) return [];

  return [...totals.entries()]
    .map(([category, revenue]) => ({
      category,
      revenue: Math.round(revenue * 100) / 100,
      percentage: Math.round((revenue / totalRevenue) * 1000) / 10,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

async function getTrafficSources(orderWhere: Prisma.OrderWhereInput) {
  const [usersCount, distinctCustomers] = await Promise.all([
    prisma.user.count(),
    prisma.order.findMany({
      where: orderWhere,
      select: { user_id: true },
      distinct: ['user_id'],
    }),
  ]);

  const activeCustomers = distinctCustomers.length;
  const inactiveUsers = Math.max(usersCount - activeCustomers, 0);
  const totalBase = activeCustomers + inactiveUsers;

  if (totalBase === 0) {
    return [];
  }

  const activePct = Math.round((activeCustomers / totalBase) * 1000) / 10;
  const inactivePct = Math.round((inactiveUsers / totalBase) * 1000) / 10;

  return [
    { source: 'Clients actifs', visitors: activeCustomers, percentage: activePct },
    { source: 'Clients inactifs', visitors: inactiveUsers, percentage: inactivePct },
  ];
}

async function getConversionMetrics(orderWhere: Prisma.OrderWhereInput) {
  const [totalUsers, periodOrders, itemsAggregate] = await Promise.all([
    prisma.user.count(),
    prisma.order.findMany({
      where: orderWhere,
      select: { user_id: true },
    }),
    prisma.orderItem.aggregate({
      where: {
        order: orderWhere,
      },
      _sum: { quantity: true },
    }),
  ]);

  const activeCustomers = new Set(periodOrders.map((order) => order.user_id)).size;
  const conversionRate = totalUsers > 0 ? (activeCustomers / totalUsers) * 100 : 0;

  const ordersByUser = new Map<string, number>();
  for (const order of periodOrders) {
    ordersByUser.set(order.user_id, (ordersByUser.get(order.user_id) || 0) + 1);
  }

  const retainedCustomers = [...ordersByUser.values()].filter((count) => count > 1).length;
  const retentionRate = activeCustomers > 0 ? (retainedCustomers / activeCustomers) * 100 : 0;

  const totalItems = itemsAggregate._sum.quantity || 0;
  const pagesPerSession = periodOrders.length > 0 ? totalItems / periodOrders.length : 0;

  return {
    conversionRate: Math.round(conversionRate * 10) / 10,
    retentionRate: Math.round(retentionRate * 10) / 10,
    pagesPerSession: Math.round(pagesPerSession * 10) / 10,
  };
}

/**
 * @swagger
 * /api/v1/analytics:
 *   get:
 *     summary: Récupérer les données d'analyse générales (Admin)
 *     tags: [Analyses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Date de début (YYYY-MM-DD)
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Date de fin (YYYY-MM-DD)
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [7d, 30d, 3m, 12m]
 *         description: Période prédéfinie
 *     responses:
 *       200:
 *         description: Données d'analyse récupérées avec succès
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
 *                     totalRevenue:
 *                       type: number
 *                     totalOrders:
 *                       type: integer
 *                     totalCustomers:
 *                       type: integer
 *                     averageOrderValue:
 *                       type: number
 *                     topProducts:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                           name:
 *                             type: string
 *                           sales:
 *                             type: integer
 *                           revenue:
 *                             type: number
 *                     salesByPeriod:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           date:
 *                             type: string
 *                           revenue:
 *                             type: number
 *                           orders:
 *                             type: integer
 *                     categoryStats:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           category:
 *                             type: string
 *                           revenue:
 *                             type: number
 *                           percentage:
 *                             type: number
 *                     trafficSources:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           source:
 *                             type: string
 *                           visitors:
 *                             type: integer
 *                           percentage:
 *                             type: number
 *                     conversionRate:
 *                       type: number
 *                     retentionRate:
 *                       type: number
 *                     pagesPerSession:
 *                       type: number
 */
router.get('/', async (req, res) => {
  try {
    const orderWhere = buildOrderDateFilter(req.query as Record<string, unknown>);

    const [orders, topProducts, salesByPeriod, categoryStats, trafficSources, conversionMetrics] =
      await Promise.all([
        prisma.order.findMany({
          where: orderWhere,
          select: {
            user_id: true,
            total: true,
            payment_status: true,
          },
        }),
        getTopProducts(orderWhere),
        getSalesByPeriod(orderWhere),
        getCategoryStats(orderWhere),
        getTrafficSources(orderWhere),
        getConversionMetrics(orderWhere),
      ]);

    const totalOrders = orders.length;
    const completedOrders = orders.filter((order) => order.payment_status === 'completed');
    const totalRevenue = completedOrders.reduce((sum, order) => sum + toSafeNumber(order.total), 0);
    const totalCustomers = new Set(orders.map((order) => order.user_id)).size;
    const averageOrderValue = completedOrders.length > 0 ? totalRevenue / completedOrders.length : 0;

    const analyticsData = {
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalOrders,
      totalCustomers,
      averageOrderValue: Math.round(averageOrderValue * 100) / 100,
      topProducts,
      salesByPeriod,
      categoryStats,
      trafficSources,
      conversionRate: conversionMetrics.conversionRate,
      retentionRate: conversionMetrics.retentionRate,
      pagesPerSession: conversionMetrics.pagesPerSession,
    };

    res.json({
      success: true,
      data: analyticsData,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des analyses:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined,
    });
  }
});

/**
 * @swagger
 * /api/v1/analytics/sales:
 *   get:
 *     summary: Récupérer les ventes par période (Admin)
 *     tags: [Analyses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [7d, 30d, 3m, 12m]
 *     responses:
 *       200:
 *         description: Ventes par période récupérées
 */
router.get('/sales', async (req, res) => {
  try {
    const orderWhere = buildOrderDateFilter(req.query as Record<string, unknown>);
    const salesData = await getSalesByPeriod(orderWhere);

    res.json({
      success: true,
      data: salesData,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des ventes:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur',
    });
  }
});

/**
 * @swagger
 * /api/v1/analytics/categories:
 *   get:
 *     summary: Récupérer les statistiques par catégorie (Admin)
 *     tags: [Analyses]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Statistiques par catégorie récupérées
 */
router.get('/categories', async (req, res) => {
  try {
    const orderWhere = buildOrderDateFilter(req.query as Record<string, unknown>);
    const categoryStats = await getCategoryStats(orderWhere);

    res.json({
      success: true,
      data: categoryStats,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des stats catégories:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur',
    });
  }
});

/**
 * @swagger
 * /api/v1/analytics/top-products:
 *   get:
 *     summary: Récupérer les produits les plus populaires (Admin)
 *     tags: [Analyses]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Produits populaires récupérés
 */
router.get('/top-products', async (req, res) => {
  try {
    const orderWhere = buildOrderDateFilter(req.query as Record<string, unknown>);
    const topProducts = await getTopProducts(orderWhere);

    res.json({
      success: true,
      data: topProducts,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des top produits:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur',
    });
  }
});

/**
 * @swagger
 * /api/v1/analytics/conversion:
 *   get:
 *     summary: Récupérer les métriques de conversion (Admin)
 *     tags: [Analyses]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Métriques de conversion récupérées
 */
router.get('/conversion', async (req, res) => {
  try {
    const orderWhere = buildOrderDateFilter(req.query as Record<string, unknown>);
    const conversionMetrics = await getConversionMetrics(orderWhere);

    res.json({
      success: true,
      data: conversionMetrics,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des métriques:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur',
    });
  }
});

/**
 * @swagger
 * /api/v1/analytics/traffic:
 *   get:
 *     summary: Récupérer les sources de trafic (Admin)
 *     tags: [Analyses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [7d, 30d, 3m, 12m]
 *     responses:
 *       200:
 *         description: Sources de trafic récupérées
 */
router.get('/traffic', async (req, res) => {
  try {
    const orderWhere = buildOrderDateFilter(req.query as Record<string, unknown>);
    const trafficSources = await getTrafficSources(orderWhere);

    res.json({
      success: true,
      data: trafficSources,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Erreur lors de la récupération du trafic:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur',
    });
  }
});

export default router;
