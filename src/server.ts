import app from './app';
import { config } from './core/config';
import { prisma } from './core/prisma/client';
import redisService from './core/services/redisService';
import { MonitoringService } from './core/services/monitoringService';
import { FeatureFlagService } from './core/services/featureFlagService';
import { RollbackService } from './core/services/rollbackService';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const startServer = async () => {
  try {
    // Test database connection
    try {
      await prisma.$connect();
      console.log('✅ Database connected successfully');
    } catch (dbError) {
      console.warn(
        '⚠️ Database connection failed, server will start in offline mode:',
        String(dbError)
      );
      console.warn('Some features may not work properly without database connection');
    }

    // Connect to Redis (optional)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const redisConnected = await redisService.connect();
    if (redisConnected) {
      console.log('✅ Redis connected successfully');
    } else {
      console.log('⚠️ Redis not available, running without cache');
    }

    // Initialize feature flags
    FeatureFlagService.initialize();
    console.log('✅ Feature flags initialized');

    // Record deployment for rollback monitoring
    const version = process.env.npm_package_version || '1.0.0';
    const commitHash = process.env.GIT_COMMIT || 'unknown';
    RollbackService.recordDeployment(version, commitHash);
    console.log(`✅ Deployment recorded: ${version} (${commitHash})`);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const server = app.listen(config.port, () => {
      console.log(`🚀 Server running on port ${config.port}`);
      console.log(`📊 Environment: ${config.nodeEnv}`);
      console.log(`📈 Monitoring: http://localhost:${config.port}/metrics`);
    });

    // Démarrer la collecte périodique des métriques
    MonitoringService.startPeriodicCollection();

    // Graceful shutdown
    process.on('SIGTERM', async () => {
      console.log('🛑 SIGTERM received, shutting down gracefully');
      server.close(async () => {
        await redisService.disconnect();
        await prisma.$disconnect();
        console.log('✅ Redis and database disconnected');
        process.exit(0);
      });
    });

    process.on('SIGINT', async () => {
      console.log('🛑 SIGINT received, shutting down gracefully');
      server.close(async () => {
        await redisService.disconnect();
        await prisma.$disconnect();
        console.log('✅ Redis and database disconnected');
        process.exit(0);
      });
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    await redisService.disconnect();
    await prisma.$disconnect();
    process.exit(1);
  }
};

startServer();
