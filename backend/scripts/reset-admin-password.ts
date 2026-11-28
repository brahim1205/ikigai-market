/**
 * Script pour réinitialiser le mot de passe admin
 * Usage: npx ts-node scripts/reset-admin-password.ts
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const ADMIN_PHONE = process.env.ADMIN_PHONE || '+221787152818';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'AdminSecure@2024!';

async function resetAdminPassword() {
  console.log('🔐 Réinitialisation du mot de passe admin...\n');

  // Vérifier si l'admin existe
  const existingAdmin = await prisma.user.findUnique({
    where: { phone: ADMIN_PHONE },
  });

  if (!existingAdmin) {
    console.log('⚠️  Aucun utilisateur trouvé avec ce numéro:', ADMIN_PHONE);
    return;
  }

  // Hacher le nouveau mot de passe
  const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

  // Mettre à jour le mot de passe
  await prisma.user.update({
    where: { id: existingAdmin.id },
    data: { password: hashedPassword },
  });

  console.log('✅ Mot de passe admin réinitialisé avec succès !\n');
  console.log('📋 Identifiants:');
  console.log(`   Téléphone: ${ADMIN_PHONE}`);
  console.log(`   Mot de passe: ${ADMIN_PASSWORD}`);
}

resetAdminPassword()
  .catch((e) => {
    console.error('❌ Erreur:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
