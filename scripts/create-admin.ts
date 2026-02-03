/**
 * Script pour créer un utilisateur admin
 * Usage: npx ts-node scripts/create-admin.ts
 *
 * Variables d'environnement:
 * - ADMIN_PHONE: Numéro de téléphone de l'admin
 * - ADMIN_PASSWORD: Mot de passe de l'admin
 * - ADMIN_FULL_NAME: Nom complet de l'admin
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const prisma = new PrismaClient();

const ADMIN_PHONE = process.env.ADMIN_PHONE;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const ADMIN_FULL_NAME = process.env.ADMIN_FULL_NAME || 'Administrateur';

async function createAdmin() {
  if (!ADMIN_PHONE || !ADMIN_PASSWORD) {
    console.log("🔐 Création de l'utilisateur admin");
    console.log('');
    console.log("Veuillez définir les variables d'environnement:");
    console.log('  ADMIN_PHONE=+22177xxxxxxx');
    console.log('  ADMIN_PASSWORD=votre_mot_de_passe');
    console.log('  ADMIN_FULL_NAME="Votre Nom"');
    console.log('');
    console.log('Exemple:');
    console.log(
      '  ADMIN_PHONE=+22177xxxxxxx ADMIN_PASSWORD=votre_mot_de_passe npx ts-node scripts/create-admin.ts'
    );
    return;
  }

  console.log("🔐 Création de l'utilisateur admin...\n");

  // Vérifier si l'admin existe déjà
  const existingAdmin = await prisma.user.findUnique({
    where: { phone: ADMIN_PHONE },
  });

  if (existingAdmin) {
    console.log('⚠️  Un utilisateur avec ce numéro existe déjà:');
    console.log(`   ID: ${existingAdmin.id}`);
    console.log(`   Rôle: ${existingAdmin.role}`);
    console.log('\n✅ Admin déjà créé !');
    return;
  }

  // Hacher le mot de passe
  const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

  // Créer l'admin
  const admin = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      phone: ADMIN_PHONE,
      full_name: ADMIN_FULL_NAME,
      password: hashedPassword,
      role: 'admin',
    },
  });

  console.log('✅ Utilisateur admin créé avec succès !\n');
  console.log('📋 Identifiants de connexion:');
  console.log(`   Téléphone: ${ADMIN_PHONE}`);
  console.log(`   Mot de passe: [protégé]`);
  console.log(`\n🆔 ID Admin: ${admin.id}`);
}

createAdmin()
  .catch((e) => {
    console.error('❌ Erreur:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
