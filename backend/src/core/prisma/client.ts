import { PrismaClient } from '@prisma/client';
import logger from '../utils/logger';


const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Configurer les limites de connexion pour Neon
// Le plan gratuit a une limite de 21 connexions
let databaseUrl = process.env.DATABASE_URL || '';

if (databaseUrl.includes('neon') && !databaseUrl.includes('connection_limit')) {
  // Ajouter des paramètres de pool pour éviter l'épuisement des connexions
  const separator = databaseUrl.includes('?') ? '&' : '?';
  databaseUrl = `${databaseUrl}${separator}connection_limit=5&pool_timeout=30`;
  logger.info('Neon detected - configured connection pool: limit=5, timeout=30s');
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: databaseUrl,
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

// Gestion de la déconnexion propre
if (process.env.NODE_ENV !== 'test') {
  process.on('beforeExit', async () => {
    await prisma.$disconnect();
  });
}
