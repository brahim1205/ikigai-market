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
import adminSettingsRoutes from './api/v1/routes/adminSettingsRoutes';
import userRoutes from './api/v1/routes/userRoutes';
import clientRoutes from './api/v1/routes/clientRoutes';
import campaignRoutes from './api/v1/routes/campaignRoutes';
import paymentSettingsRoutes from './api/v1/routes/paymentSettingsRoutes';
import analyticsRoutes from './api/v1/routes/analyticsRoutes';
import promoCodeRoutes from './api/v1/routes/promoCodeRoutes';
import notificationRoutes from './api/v1/routes/notificationRoutes';
import cartRoutes from './api/v1/routes/cartRoutes';
import wishlistRoutes from './api/v1/routes/wishlistRoutes';
import newsletterRoutes from './api/v1/routes/newsletterRoutes';
import { errorHandler } from './core/middlewares/errorHandler';
import { cacheMiddleware, noCacheMiddleware } from './core/middlewares/cache';
import { csrfMiddleware } from './core/middlewares/csrf';
import { correlationMiddleware } from './core/utils/correlation';
import { register, httpRequestDuration, httpRequestsTotal } from './core/services/metricsService';
import { MonitoringService } from './core/services/monitoringService';
import { swaggerUi, specs } from './core/config/swagger';
import { prisma } from './core/prisma/client';
import redisService from './core/services/redisService';
import { TracingService } from './core/services/tracingService';
import { config } from './core/config';
import { adminSettingsController } from './api/v1/controllers/adminSettingsController';

const app = express();
const isProduction = config.nodeEnv === 'production';

if (isProduction) {
  // Needed behind reverse proxies (Nginx/Render/Heroku) for secure cookies and IP handling.
  const trustProxy =
    process.env.TRUST_PROXY !== undefined ? Number(process.env.TRUST_PROXY) || 1 : 1;
  app.set('trust proxy', trustProxy);
}

// Correlation ID middleware (doit être en premier)
app.use(correlationMiddleware);

// Tracing middleware (doit être très tôt)
app.use(TracingService.tracingMiddleware());

// Metrics middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;

    const endpoint = req.route?.path || req.path;

    // Métriques Prometheus existantes
    httpRequestDuration.labels(req.method, endpoint, res.statusCode.toString()).observe(duration);
    httpRequestsTotal.labels(req.method, endpoint, res.statusCode.toString()).inc();

    // Métriques avancées
    MonitoringService.recordResponseTime(endpoint, req.method, duration);
  });
  next();
});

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
  // Le renouvellement de session n'est pas une tentative de mot de passe : le bloquer
  // déconnecterait des clients légitimes partageant la même IP (CGNAT des opérateurs).
  skip: (req) => req.path === '/refresh' || req.path === '/logout',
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
    contentSecurityPolicy: isProduction
      ? {
          directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
            fontSrc: ["'self'", 'https://fonts.gstatic.com'],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", 'data:', 'https:'],
            connectSrc: ["'self'", 'https://paytech.sn'],
            frameSrc: ["'self'", 'https://paytech.sn'],
            objectSrc: ["'none'"],
            upgradeInsecureRequests: [],
          },
        }
      : false,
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
// Les flux SSE ne doivent pas être compressés : gzip met les événements en tampon
// et le navigateur ne reçoit rien en temps réel.
app.use(
  compression({
    filter: (req, res) =>
      req.headers.accept === 'text/event-stream' || req.path.endsWith('/stream')
        ? false
        : compression.filter(req, res),
  })
);

const envOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

// Additional production origins that should always be allowed
const additionalProductionOrigins = [
  'https://api.ikigaimarketsn.com',
  'https://www.ikigaimarketsn.com',
  'https://ikigaimarketsn.com', // Frontend sans www
];

const localDevOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:4173',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'http://127.0.0.1:4173',
  'http://127.0.0.1:5173',
];

// Allow local network IPs (192.168.x.x, 10.x.x.x, 172.16-31.x.x)
const isLocalNetworkOrigin = (origin: string): boolean => {
  try {
    const url = new URL(origin);
    const hostname = url.hostname;
    // Check if it's a local network IP
    if (hostname.startsWith('192.168.')) return true;
    if (hostname.startsWith('10.')) return true;
    // Check 172.16-31.x.x range
    if (hostname.startsWith('172.')) {
      const parts = hostname.split('.');
      const secondOctet = parseInt(parts[1], 10);
      if (!isNaN(secondOctet) && secondOctet >= 16 && secondOctet <= 31) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
};

const allowedOrigins = new Set(
  [
    config.frontendUrl,
    ...envOrigins,
    ...(isProduction ? additionalProductionOrigins : localDevOrigins),
  ].filter(Boolean)
);

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (mobile apps, curl, etc.)
      if (!origin) return callback(null, true);

      if (allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      // Local network origins are useful for device testing, but not for production.
      if (!isProduction && isLocalNetworkOrigin(origin)) {
        return callback(null, true);
      }

      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-CSRF-Token'],
  })
);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(csrfMiddleware);

// Cache middleware pour les routes publiques
app.use('/api/v1/products', cacheMiddleware(60)); // 1 min (+ revalidation ETag par contenu)
app.use('/api/v1/categories', cacheMiddleware(300)); // 5 min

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

// API Documentation. Keep disabled in production unless explicitly exposed behind auth/network policy.
if (!isProduction || process.env.EXPOSE_API_DOCS === 'true') {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));
}

// Metrics endpoint for Prometheus
app.get('/metrics', async (req, res) => {
  if (isProduction && process.env.EXPOSE_PUBLIC_METRICS !== 'true') {
    res.status(404).end();
    return;
  }

  try {
    res.set('Content-Type', register.contentType);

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
app.get('/api/v1/maintenance', adminSettingsController.getPublicMaintenanceStatus);
app.use('/api/v1/admin/settings', adminSettingsRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/client', clientRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/campaigns', campaignRoutes);
app.use('/api/v1/newsletter', newsletterRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/search', searchRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1', promoCodeRoutes);
app.use('/api/v1', notificationRoutes);
app.use('/api/v1/cart', cartRoutes);
app.use('/api/v1/wishlist', wishlistRoutes);
app.use('/api/v1/payment-settings', paymentSettingsRoutes);

// Error handling
app.use(errorHandler);

export default app;
