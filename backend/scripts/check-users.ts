import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkUsers() {
  try {
    console.log('👥 Vérification des utilisateurs...\n');

    const users = await prisma.user.findMany({
      select: {
        id: true,
        full_name: true,
        phone: true,
        role: true,
        created_at: true,
      },
      take: 10,
    });

    console.log(`📊 ${users.length} utilisateurs trouvés:\n`);

    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.full_name}`);
      console.log(`   Téléphone: ${user.phone}`);
      console.log(`   Rôle: ${user.role}`);
      console.log(`   Créé le: ${user.created_at.toLocaleDateString('fr-FR')}`);
      console.log('');
    });
  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUsers();
