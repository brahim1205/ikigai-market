import { useCallback } from 'react';
import { useCartStore } from '../store/useCartStore';
import { useWishlistStore } from '../store/useWishlistStore';
import { useToast } from '../components/ui/Toast';
import { isInStock, toStoreItem, type PublicProduct } from '../lib/product';

/**
 * Actions panier et favoris partagées par toutes les cartes produit.
 * Le panier et les favoris fonctionnent sans compte (stockés localement).
 */
export function useProductActions() {
  const addItem = useCartStore((s) => s.addItem);
  const toggleItem = useWishlistStore((s) => s.toggleItem);
  const wishlist = useWishlistStore((s) => s.items);
  const { addToast } = useToast();

  const isFavorite = useCallback(
    (productId: number) => wishlist.some((item) => item.product_id === productId),
    [wishlist]
  );

  const addToCart = useCallback(
    async (product: PublicProduct, quantity = 1) => {
      if (!isInStock(product)) {
        addToast(`${product.name} est épuisé pour le moment.`, 'warning');
        return;
      }
      try {
        await addItem(toStoreItem(product), quantity);
        addToast(`${product.name} ajouté au panier`, 'success', 2500);
      } catch {
        addToast("Impossible d'ajouter ce produit. Réessayez.", 'error');
      }
    },
    [addItem, addToast]
  );

  const toggleFavorite = useCallback(
    async (product: PublicProduct) => {
      const wasFavorite = isFavorite(product.id);
      await toggleItem(toStoreItem(product));
      addToast(wasFavorite ? 'Retiré des favoris' : 'Ajouté aux favoris', 'info', 2000);
    },
    [toggleItem, isFavorite, addToast]
  );

  return { addToCart, toggleFavorite, isFavorite };
}
