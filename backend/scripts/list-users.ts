import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function listUsers() {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        phone: true,
        full_name: true,
        role: true,
        created_at: true,
      },
      orderBy: {
        created_at: 'desc',
      },
    });

    console.log('📋 Liste des utilisateurs :');
    console.log('=====================================');

    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.full_name} (${user.phone})`);
      console.log(`   Rôle: ${user.role}`);
      console.log(`   ID: ${user.id}`);
      console.log(`   Créé: ${user.created_at.toISOString()}`);
      console.log('-------------------------------------');
    });
  } catch (error) {
    console.error(' Erreur:', error);
  } finally {
    await prisma.$disconnect();
  }
}

listUsers();
