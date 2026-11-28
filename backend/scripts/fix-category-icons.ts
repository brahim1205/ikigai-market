import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function fixCategoryIcons() {
  console.log('🔄 Correction des icônes de catégories...\n');

  // Liste complète des catégories avec leurs icônes
  const iconUpdates = [
    { name: 'Fruits & Légumes', icon: 'Carotte' },
    { name: 'fruits', icon: 'Carotte' },
    { name: 'Fruits', icon: 'Carotte' },
    { name: 'Légumes', icon: 'Feuille' },
    { name: 'Viandes & Poissons', icon: 'Poulet' },
    { name: 'Viandes', icon: 'Poulet' },
    { name: 'Poissons', icon: 'Poisson' },
    { name: 'Produits Laitiers', icon: 'Lait' },
    { name: 'Laitier', icon: 'Lait' },
    { name: 'Épicerie', icon: 'Panier' },
    { name: 'Epicerie', icon: 'Panier' },
    { name: 'Boissons', icon: 'Biere' },
    { name: 'Pain & Pâtisserie', icon: 'Pain' },
    { name: 'Pain', icon: 'Pain' },
    { name: 'Pâtisserie', icon: 'Croissant' },
    { name: 'Snacks', icon: 'Cookie' },
    { name: ' Surgelés', icon: 'Refrigerateur' },
    { name: 'Bio', icon: 'Feuille' },
    { name: 'Bébé', icon: 'Panier' },
    { name: 'Maison', icon: 'Panier' },
    { name: 'default', icon: 'Panier' },
  ];

  // Obtenir toutes les catégories
  const categories = await prisma.category.findMany();
  console.log(`📊 ${categories.length} catégories trouvées\n`);

  // Afficher les icônes actuelles
  console.log('Icônes actuelles:');
  for (const cat of categories) {
    console.log(`  - ${cat.name}: "${cat.icon || 'NULL'}"`);
  }
  console.log('');

  // Mettre à jour chaque catégorie
  for (const update of iconUpdates) {
    const category = await prisma.category.findFirst({
      where: { 
        name: { 
          equals: update.name, 
          mode: 'insensitive' 
        } 
      },
    });

    if (category) {
      await prisma.category.update({
        where: { id: category.id },
        data: { icon: update.icon },
      });
      console.log(`✅ "${category.name}" → "${update.icon}"`);
    }
  }

  // Mettre à jour les catégories restantes avec des icônes par défaut
  const remainingCategories = await prisma.category.findMany({
    where: { icon: null },
  });

  const defaultIcons = ['Panier', 'Carotte', 'Poulet', 'Lait', 'Cafe', 'Pain', 'Pizza', 'Biere'];
  let iconIndex = 0;

  for (const cat of remainingCategories) {
    const icon = defaultIcons[iconIndex % defaultIcons.length];
    await prisma.category.update({
      where: { id: cat.id },
      data: { icon },
    });
    console.log(`✅ "${cat.name}" → "${icon}" (défaut)`);
    iconIndex++;
  }

  console.log('\n🎉 Correction terminée!');

  // Afficher les nouvelles icônes
  console.log('\n📊 Nouvelles icônes:');
  const updatedCategories = await prisma.category.findMany();
  for (const cat of updatedCategories) {
    console.log(`  - ${cat.name}: "${cat.icon}"`);
  }
}

fixCategoryIcons()
  .catch((e) => {
    console.error('❌ Erreur:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
