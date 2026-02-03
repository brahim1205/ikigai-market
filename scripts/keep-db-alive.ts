#!/usr/bin/env ts-node

/**
 * Script pour maintenir la base de données Neon active en envoyant des requêtes périodiques
 * Usage: ts-node scripts/keep-db-alive.ts
 */

import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';

dotenv.config();

const INTERVAL_MS = 2 * 60 * 1000; // 2 minutes
const prisma = new PrismaClient();

async function keepAlive(): Promise<void> {
  try {
    console.log(`[${new Date().toISOString()}] Garder la DB active...`);

    // Requête simple pour maintenir la connexion
    const result = await prisma.$queryRaw`SELECT 1 as keep_alive`;

    console.log(`[${new Date().toISOString()}] ✅ DB active - Résultat:`, result);
  } catch (error) {
    console.error(`[${new Date().toISOString()}] ❌ Erreur DB:`, error);
  } finally {
    await prisma.$disconnect();
  }
}

function main() {
  console.log(`🚀 Démarrage du keep-alive DB`);
  console.log(`⏰ Intervalle: ${INTERVAL_MS / 1000 / 60} minutes`);
  console.log('Appuyez Ctrl+C pour arrêter\n');

  // Test initial
  keepAlive();

  // Test périodique
  const interval = setInterval(() => {
    keepAlive();
  }, INTERVAL_MS);

  // Gestion de l'arrêt propre
  process.on('SIGINT', () => {
    console.log('\n🛑 Arrêt du keep-alive DB...');
    clearInterval(interval);
    process.exit(0);
  });
}

main();
