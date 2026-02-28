/**
 * Script to clean up expired password reset codes and attempts
 * Run periodically (e.g., every hour via cron) to prevent database bloat
 * 
 * Usage: npx ts-node scripts/clean-expired-password-codes.ts
 * 
 * Cron example (every hour):
 * 0 * * * * cd /home/ikigai/IKIGA-Market-BACKEND && npx ts-node scripts/clean-expired-password-codes.ts >> logs/cleanup.log 2>&1
 */

import { prisma } from '../src/core/prisma/client';
import { cleanupOldAttempts } from '../src/api/v1/services/authService';

async function cleanupExpiredCodes(): Promise<void> {
  console.log('🧹 Starting cleanup of expired password reset codes...');
  
  try {
    // Delete all expired codes (regardless of whether they were used)
    const result = await prisma.passwordResetCode.deleteMany({
      where: {
        expiresAt: { lt: new Date() },
      },
    });
    
    console.log(`✅ Deleted ${result.count} expired password reset code(s)`);
    
    // Also clean up old used codes (older than 24 hours)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const usedResult = await prisma.passwordResetCode.deleteMany({
      where: {
        usedAt: { lt: oneDayAgo },
      },
    });
    
    if (usedResult.count > 0) {
      console.log(`✅ Deleted ${usedResult.count} old used password reset code(s)`);
    }
    
    // Clean up old failed attempts (using the exported function from authService)
    await cleanupOldAttempts();
    
    console.log('✨ Cleanup completed successfully');
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run if called directly
cleanupExpiredCodes();
