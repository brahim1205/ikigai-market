import app from './app';
import { config } from './core/config';
import { prisma } from './core/prisma/client';
import redisService from './core/services/redisService';
import { MonitoringService } from './core/services/monitoringService';

 
const startServer = async () => {
  try {
    // Test database connection
    try {
      await prisma.$connect();
      console.log('✅ Database connected successfully');
    } catch (dbError) {
      if (config.nodeEnv === 'production') {
        throw dbError;
      }

      console.warn(
        '⚠️ Database connection failed, server will start in offline mode:',
        String(dbError)
      );
      console.warn('Some features may not work properly without database connection');
    }

    // Connect to Redis (optional)
     
    const redisConnected = await redisService.connect();
    if (redisConnected) {
      console.log('✅ Redis connected successfully');
    } else {
      console.log('⚠️ Redis not available, running without cache');
    }



     
    const server = app.listen(config.port, () => {
      console.log(`🚀 Server running on port ${config.port}`);
      console.log(`📊 Environment: ${config.nodeEnv}`);
      console.log(`📈 Monitoring: http://localhost:${config.port}/metrics`);
    });

    // Échec d'écoute (ex. port déjà utilisé) : arrêter clairement au lieu d'afficher "running"
    server.on('error', (error: NodeJS.ErrnoException) => {
      console.error(
        error.code === 'EADDRINUSE'
          ? `❌ Le port ${config.port} est déjà utilisé par un autre processus.`
          : `❌ Impossible de démarrer le serveur: ${error.message}`
      );
      process.exit(1);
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
