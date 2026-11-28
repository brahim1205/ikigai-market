/**
 * Script de nettoyage des commandes orphelines
 * Annule les commandes impayées après un délai configurable
 * 
 * Usage: npx ts-node scripts/cleanup-orphan-orders.ts
 * ou: node dist/scripts/cleanup-orphan-orders.js (après build)
 * 
 * Cron recommandé: Tous les jours à 2h00 du matin
 * 0 2 * * * cd /path/to/app && npm run cleanup:orders
 */

import { prisma } from '../src/core/prisma/client';
import { PaymentStatus, OrderStatus } from '@prisma/client';

// Délai avant annulation des commandes impayées (en heures)
const ORPHAN_ORDER_HOURS = 24;

// Statuts de paiement qui sont considered comme "impayés"
const UNPAID_PAYMENT_STATUSES: PaymentStatus[] = ['pending', 'failed', 'cancelled'];

async function cleanupOrphanOrders() {
  console.log('🔄 Début du nettoyage des commandes orphelines...');
  
  const cutoffDate = new Date();
  cutoffDate.setHours(cutoffDate.getHours() - ORPHAN_ORDER_HOURS);
  
  try {
    // Trouver les commandes impayées plus anciennes que le délai
    const orphanOrders = await prisma.order.findMany({
      where: {
        payment_status: {
          in: UNPAID_PAYMENT_STATUSES,
        },
        status: 'pending',
        created_at: {
          lt: cutoffDate,
        },
      },
      select: {
        id: true,
        user_id: true,
        total: true,
        created_at: true,
        payment_method: true,
      },
    });

    if (orphanOrders.length === 0) {
      console.log('✅ Aucune commande orpheline à nettoyer.');
      return;
    }

    console.log(`📋 ${orphanOrders.length} commande(s) orpheline(s) trouvée(s)`);

    // Annuler chaque commande orpheline
    let cancelledCount = 0;
    for (const order of orphanOrders) {
      try {
        await prisma.order.update({
          where: { id: order.id },
          data: {
            status: 'cancelled' as OrderStatus,
            payment_status: 'cancelled' as PaymentStatus,
          },
        });

        // Optionnel: Envoyer un email de notification à l'utilisateur
        // await sendCancellationEmail(order.user_id, order.id);
        
        cancelledCount++;
        console.log(`❌ Commande ${order.id} annulée (créée le ${order.created_at.toISOString()})`);
      } catch (error) {
        console.error(`⚠️ Erreur lors de l'annulation de la commande ${order.id}:`, error);
      }
    }

    console.log(`✅ Nettoyage terminé: ${cancelledCount}/${orphanOrders.length} commandes annulées.`);
    
    // Statistiques pour le monitoring
    console.log({
      totalFound: orphanOrders.length,
      totalCancelled: cancelledCount,
      cutoffDate: cutoffDate.toISOString(),
      orphanOrderHours: ORPHAN_ORDER_HOURS,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('❌ Erreur lors du nettoyage des commandes orphelines:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Exécuter le script
cleanupOrphanOrders()
  .then(() => {
    console.log('👋 Script terminé avec succès.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Erreur fatale:', error);
    process.exit(1);
  });
