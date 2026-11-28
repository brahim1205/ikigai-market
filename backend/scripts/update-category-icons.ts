import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔄 Mise à jour des icônes de catégories...');

  // Mapping des anciennes icônes vers les nouvelles
  const iconUpdates = [
    { name: 'Fruits & Légumes', icon: 'Carotte' },
    { name: 'Viandes & Poissons', icon: 'Poulet' },
    { name: 'Produits Laitiers', icon: 'Lait' },
    { name: 'Épicerie', icon: 'Panier' },
    { name: 'Boissons', icon: 'Cafe' },
    { name: 'Pain & Pâtisserie', icon: 'Pain' },
  ];

  for (const update of iconUpdates) {
    const category = await prisma.category.findFirst({
      where: { name: update.name },
    });

    if (category) {
      await prisma.category.update({
        where: { id: category.id },
        data: { icon: update.icon },
      });
      console.log(`✅ Catégorie "${update.name}" mise à jour avec l'icône "${update.icon}"`);
    } else {
      console.log(`⚠️ Catégorie "${update.name}" non trouvée`);
    }
  }

  console.log('🎉 Mise à jour terminée!');
}

main()
  .catch((e) => {
    console.error('❌ Erreur:', e);
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
