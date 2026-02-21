import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function purgeCatalog() {
  console.log('🧹 Purge du catalogue (produits + catégories)...');

  const productIds = await prisma.product.findMany({
    select: { id: true },
  });
  const ids = productIds.map((product) => product.id);

  if (ids.length === 0) {
    // Éviter une suppression inutile; on supprime quand même les catégories ensuite.
    console.log('ℹ️ Aucun produit trouvé');
  }

  const result = await prisma.$transaction(async (tx) => {
    // Supprimer les relations dépendantes des produits pour respecter les contraintes FK.
    const deletedReviews = await tx.productReview.deleteMany({
      where: { product_id: { in: ids } },
    });
    const deletedWishlists = await tx.wishlist.deleteMany({
      where: { product_id: { in: ids } },
    });
    const deletedWishlistItems = await tx.wishlistItem.deleteMany({
      where: { product_id: { in: ids } },
    });
    const deletedCartItems = await tx.cartItem.deleteMany({
      where: { product_id: { in: ids } },
    });
    const deletedOrderItems = await tx.orderItem.deleteMany({
      where: { product_id: { in: ids } },
    });
    const deletedImages = await tx.productImage.deleteMany({
      where: { product_id: { in: ids } },
    });
    const deletedProducts = await tx.product.deleteMany({
      where: { id: { in: ids } },
    });

    // Casser la hiérarchie parent/enfant avant suppression massive des catégories.
    await tx.category.updateMany({
      data: { parent_id: null },
    });
    const deletedCategories = await tx.category.deleteMany({});

    return {
      deletedReviews: deletedReviews.count,
      deletedWishlists: deletedWishlists.count,
      deletedWishlistItems: deletedWishlistItems.count,
      deletedCartItems: deletedCartItems.count,
      deletedOrderItems: deletedOrderItems.count,
      deletedImages: deletedImages.count,
      deletedProducts: deletedProducts.count,
      deletedCategories: deletedCategories.count,
    };
  });

  console.log('✅ Purge terminée');
  console.log(`- Avis supprimés: ${result.deletedReviews}`);
  console.log(`- Wishlists supprimées: ${result.deletedWishlists}`);
  console.log(`- Wishlist items supprimés: ${result.deletedWishlistItems}`);
  console.log(`- Panier items supprimés: ${result.deletedCartItems}`);
  console.log(`- Order items supprimés: ${result.deletedOrderItems}`);
  console.log(`- Images produits supprimées: ${result.deletedImages}`);
  console.log(`- Produits supprimés: ${result.deletedProducts}`);
  console.log(`- Catégories supprimées: ${result.deletedCategories}`);
  console.log('ℹ️ Aucun utilisateur/admin supprimé');
}

purgeCatalog()
  .catch((error) => {
    console.error('❌ Erreur pendant la purge du catalogue:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
