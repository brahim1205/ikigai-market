import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import authRoutes from './api/v1/routes/authRoutes';
import categoryRoutes from './api/v1/routes/categoryRoutes';
import productRoutes from './api/v1/routes/productRoutes';
import orderRoutes from './api/v1/routes/orderRoutes';
import paymentRoutes from './api/v1/routes/paymentRoutes';
import searchRoutes from './api/v1/routes/searchRoutes';
import healthRoutes from './api/v1/routes/healthRoutes';
import adminRoutes from './api/v1/routes/adminRoutes';
import userRoutes from './api/v1/routes/userRoutes';
import clientRoutes from './api/v1/routes/clientRoutes';
import campaignRoutes from './api/v1/routes/campaignRoutes';
import analyticsRoutes from './api/v1/routes/analyticsRoutes';
import promoCodeRoutes from './api/v1/routes/promoCodeRoutes';
import notificationRoutes from './api/v1/routes/notificationRoutes';
import { errorHandler } from './core/middlewares/errorHandler';
import { cacheMiddleware, noCacheMiddleware } from './core/middlewares/cache';
import { correlationMiddleware } from './core/utils/correlation';
import { register, httpRequestDuration, httpRequestsTotal } from './core/services/metricsService';
import { MonitoringService } from './core/services/monitoringService';
import { swaggerUi, specs } from './core/config/swagger';
import { prisma } from './core/prisma/client';
import redisService from './core/services/redisService';
import { FeatureFlagService } from './core/services/featureFlagService';
import { TracingService } from './core/services/tracingService';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const app = express();

// Correlation ID middleware (doit être en premier)
app.use(correlationMiddleware);

// Tracing middleware (doit être très tôt)
app.use(TracingService.tracingMiddleware());

// Metrics middleware
app.use((req, res, next) => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const start = Date.now();
  res.on('finish', () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const duration = (Date.now() - start) / 1000;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const endpoint = req.route?.path || req.path;

    // Métriques Prometheus existantes
    httpRequestDuration.labels(req.method, endpoint, res.statusCode.toString()).observe(duration);
    httpRequestsTotal.labels(req.method, endpoint, res.statusCode.toString()).inc();

    // Métriques avancées
    MonitoringService.recordResponseTime(endpoint, req.method, duration);
  });
  next();
});

import { config } from './core/config';

// =============================================================================
// SÉCURITÉ - RATE LIMITING DIFFÉRENCIÉ
// =============================================================================
// Rate limiting strict pour l'authentification (max 5 tentatives)
const authLimiter = rateLimit({
  windowMs: config.rateLimiting.auth.windowMs,
  max: config.rateLimiting.auth.max,
  message: {
    success: false,
    message: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.',
    retryAfter: 15 * 60,
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Ne pas compter les login réussis
});

// Rate limiting modéré pour les paiements
const paymentLimiter = rateLimit({
  windowMs: config.rateLimiting.payment.windowMs,
  max: config.rateLimiting.payment.max,
  message: 'Limite de paiements atteinte. Réessayez plus tard.',
});

// Rate limiting général pour l'API
const apiLimiter = rateLimit({
  windowMs: config.rateLimiting.api.windowMs,
  max: config.rateLimiting.api.max,
  message: 'Trop de requêtes. Réessayez plus tard.',
});

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:', 'http:'],
        connectSrc: ["'self'", 'https://api.paydunya.com'],
        frameSrc: ["'self'", 'https://app.paydunya.com'],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
    noSniff: true,
    xssFilter: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);
app.use(compression());
app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (mobile apps, curl, etc.)
      if (!origin) return callback(null, true);

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const allowedOrigins = [
        'http://localhost:3000',
        'http://localhost:3001', // Port utilisé par le frontend en développement
        'http://localhost:5173', // Port par défaut de Vite
        'http://127.0.0.1:3000',
        'http://127.0.0.1:3001', // Port alternatif
        'http://127.0.0.1:5173', // Port alternatif Vite
        'http://192.168.1.14:3000', // Adresse IP actuelle du frontend
        'http://192.168.1.14:3001', // Port alternatif
        'http://192.168.1.14:5173', // Port Vite sur IP
        'http://192.168.1.19:3000', // Adresse IP locale de développement
        'http://192.168.1.19:3001', // Adresse IP alternative
        'http://192.168.1.19:5173', // Port Vite sur IP alternative
        'https://ikigaifrontend.vercel.app',
        'https://ikigaimarketsn.vercel.app',
        'https://ikigai-sandy.vercel.app', // Nouveau frontend
        process.env.FRONTEND_URL,
      ].filter(Boolean);

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Cache middleware pour les routes publiques
app.use('/api/v1/products', cacheMiddleware(600)); // 10 minutes pour les produits
app.use('/api/v1/categories', cacheMiddleware(1800)); // 30 minutes pour les catégories

// Désactiver le cache pour les données sensibles
app.use('/api/v1/orders', noCacheMiddleware);
app.use('/api/v1/auth', noCacheMiddleware);
app.use('/api/v1/payments', noCacheMiddleware);

// Apply rate limiting to API routes
app.use('/api/', apiLimiter);

// Apply stricter rate limiting to auth routes
app.use('/api/v1/auth', authLimiter);

// Apply stricter rate limiting to payment routes
app.use('/api/v1/payments', paymentLimiter);

// API Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

// Metrics endpoint for Prometheus
app.get('/metrics', async (req, res) => {
  try {
    res.set('Content-Type', register.contentType);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const metrics = await register.metrics();
    res.end(metrics);
  } catch (error) {
    res.status(500).end();
  }
});

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    // Vérifier la base de données
    await prisma.$queryRaw`SELECT 1`;

    // Vérifier Redis (optionnel)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const redisOk = await redisService.ping().catch(() => false);

    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: 'healthy',
        redis: redisOk ? 'healthy' : 'unavailable',
        application: 'healthy',
      },
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: 'Service unavailable',
    });
  }
});

// Health routes (pas besoin d'authentification)
app.use('/api/v1', healthRoutes);

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/client', clientRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/campaigns', campaignRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/search', searchRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1', promoCodeRoutes);
app.use('/api/v1', notificationRoutes);

// Metrics endpoint
app.get('/metrics', async (req, res) => {
  try {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  } catch (ex) {
    res.status(500).end(ex);
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: process.env.npm_package_version || '1.0.0',
  });
});

// Error handling
app.use(errorHandler);

export default app;
