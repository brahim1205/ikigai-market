import { PrismaClient } from '@prisma/client';
import logger from '../utils/logger';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: process.env.DATABASE_URL,
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
