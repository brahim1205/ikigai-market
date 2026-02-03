import { PrismaClient } from '@prisma/client';

// Déclaration pour Node.js process
declare const process: any;

const prisma = new PrismaClient();

async function cleanDatabase() {
  console.log('🧹 Nettoyage de la base de données...');

  try {
    // Supprimer dans l'ordre pour respecter les contraintes de clés étrangères
    console.log('Suppression des avis produits...');
    await prisma.productReview.deleteMany();

    console.log('Suppression des listes de souhaits...');
    await prisma.wishlist.deleteMany();

    console.log('Suppression des éléments de liste de souhaits...');
    await prisma.wishlistItem.deleteMany();

    console.log('Suppression des éléments du panier...');
    await prisma.cartItem.deleteMany();

    console.log('Suppression des éléments de commande...');
    await prisma.orderItem.deleteMany();

    console.log('Suppression des commandes...');
    await prisma.order.deleteMany();

    console.log('Suppression des images de produits...');
    await prisma.productImage.deleteMany();

    console.log('Suppression des produits...');
    await prisma.product.deleteMany();

    console.log('Suppression des catégories...');
    await prisma.category.deleteMany();

    console.log('Suppression des tokens de rafraîchissement...');
    await prisma.refreshToken.deleteMany();

    console.log('Suppression des rôles utilisateur...');
    await prisma.userRoleEntity.deleteMany();

    // Supprimer tous les utilisateurs
    console.log('Suppression de tous les utilisateurs...');
    const deletedUsers = await prisma.user.deleteMany({});

    console.log(`✅ ${deletedUsers.count} utilisateurs supprimés`);

    console.log('✅ Base de données nettoyée avec succès !');
    console.log('🔒 Toutes les données ont été supprimées');
  } catch (error) {
    console.error('❌ Erreur lors du nettoyage :', error);
    throw error;
  }
}

cleanDatabase()
  .catch((e) => {
    console.error('❌ Erreur lors du nettoyage de la base de données:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
