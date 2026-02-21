import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();


const seedCategoryNames = [
  'Fruits & Légumes',
  'Viandes & Poissons',
  'Produits Laitiers',
  'Épicerie',
  'Boissons',
  'Pain & Pâtisserie',
];

const seedProductNames = [
  'Pommes rouges',
  'Bananes',
  'Oranges',
  'Tomates',
  'Oignons',
  'Carottes',
  'Poulet entier',
  'Steak de bœuf',
  'Poisson thon',
  'Œufs',
  'Lait frais',
  'Yaourt nature',
  'Fromage blanc',
  'Beurre',
  'Riz local',
  'Farine de blé',
  'Sucre',
  'Sel',
  'Eau minérale',
  "Jus d'orange",
  'Soda cola',
  'Baguette',
  'Pain de mie',
  'Croissant',
];

const seedPromoCodes = ['WELCOME10', 'RAMADAN2026', 'LIVRAISON500', 'WEEKEND20'];

const seedCampaignNames = [
  'Promo Bienvenue 2026',
  'Campagne Ramadan 2026',
  'Relance Clients Inactifs',
  'Annonce Réseaux Sociaux Avril',
  'Promo Accueil IKIGAI',
  'Promo Weekend',
];

async function unseedDb() {
  console.log('🧹 Suppression des données de seed...');

  // 1) Cibler les produits seed
  const seedProducts = await prisma.product.findMany({
    where: { name: { in: seedProductNames } },
    select: { id: true, name: true },
  });
  const seedProductIds = seedProducts.map((p) => p.id);

  if (seedProductIds.length > 0) {
    console.log(`📦 Produits seed trouvés: ${seedProductIds.length}`);

    await prisma.productReview.deleteMany({
      where: { product_id: { in: seedProductIds } },
    });
    await prisma.wishlist.deleteMany({
      where: { product_id: { in: seedProductIds } },
    });
    await prisma.wishlistItem.deleteMany({
      where: { product_id: { in: seedProductIds } },
    });
    await prisma.cartItem.deleteMany({
      where: { product_id: { in: seedProductIds } },
    });
    await prisma.orderItem.deleteMany({
      where: { product_id: { in: seedProductIds } },
    });
    await prisma.productImage.deleteMany({
      where: { product_id: { in: seedProductIds } },
    });

    const deletedProducts = await prisma.product.deleteMany({
      where: { id: { in: seedProductIds } },
    });
    console.log(`✅ Produits supprimés: ${deletedProducts.count}`);
  } else {
    console.log('ℹ️ Aucun produit seed trouvé');
  }

  // 2) Catégories seed
  const deletedCategories = await prisma.category.deleteMany({
    where: { name: { in: seedCategoryNames } },
  });
  console.log(`✅ Catégories seed supprimées: ${deletedCategories.count}`);

  // 3) Codes promo seed
  const deletedPromos = await prisma.promoCode.deleteMany({
    where: { code: { in: seedPromoCodes } },
  });
  console.log(`✅ Codes promo seed supprimés: ${deletedPromos.count}`);

  // 4) Campagnes seed
  const deletedCampaigns = await prisma.campaign.deleteMany({
    where: { name: { in: seedCampaignNames } },
  });
  console.log(`✅ Campagnes seed supprimées: ${deletedCampaigns.count}`);

  // 5) Conserver explicitement l'admin principal
  console.log('ℹ️ Admin +221774543741 conservé (non supprimé)');

  console.log('🎉 Suppression des données seed terminée.');
}

unseedDb()
  .catch((error) => {
    console.error('❌ Erreur suppression seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
