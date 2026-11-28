import { Heart } from 'lucide-react';
import ProductTile, { ProductGrid } from '../../../components/product/ProductTile';
import { usePublicProducts } from '../../../hooks/useCatalog';
import { useWishlistStore } from '../../../store/useWishlistStore';
import type { PublicProduct } from '../../../lib/product';
import { EmptyState } from './TabStates';

/** Favoris de l'utilisateur, avec prix et stock à jour depuis le catalogue. */
export default function FavoritesTab() {
  const items = useWishlistStore((s) => s.items);
  const { data: products = [] } = usePublicProducts();

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="Aucun favori"
        message="Touchez le cœur d’un produit pour le retrouver ici."
        actionLabel="Voir le catalogue"
        actionPath="/catalog"
      />
    );
  }

  const favorites: PublicProduct[] = items.map(
    (item) =>
      products.find((p) => p.id === item.product_id) ?? {
        id: item.product_id,
        name: item.product_name,
        price: item.product_price,
        image: item.product_image,
        category: item.product_category,
        unit: item.product_unit,
        stock: 0,
      }
  );

  return (
    <ProductGrid>
      {favorites.map((p) => (
        <ProductTile key={p.id} product={p} />
      ))}
    </ProductGrid>
  );
}
