import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkImages() {
  try {
    console.log('🔍 Vérification des images des produits...\n');

    const products = await prisma.product.findMany({
      select: {
        id: true,
        name: true,
        image: true,
      },
      take: 10,
    });

    console.log(`📊 ${products.length} produits trouvés:\n`);

    products.forEach((product, index) => {
      console.log(`${index + 1}. ${product.name}`);
      console.log(`   Image principale: ${product.image || '❌ Aucune'}`);
      console.log('');
    });

    // Vérifier les catégories aussi
    console.log('🏷️ Vérification des images des catégories...\n');

    const categories = await prisma.category.findMany({
      select: {
        id: true,
        name: true,
        image: true,
      },
      take: 10,
    });

    categories.forEach((category, index) => {
      console.log(`${index + 1}. ${category.name}: ${category.image || '❌ Aucune image'}`);
    });
  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkImages();
