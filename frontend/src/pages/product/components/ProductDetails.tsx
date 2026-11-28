import SectionHeader from '../../../components/ui/SectionHeader';
import ProductTile, { ProductGrid } from '../../../components/product/ProductTile';
import { usePublicProducts } from '../../../hooks/useCatalog';
import { isInStock } from '../../../lib/product';
import type { Product } from '../types';

/** Produits du même rayon, disponibles d'abord. */
export default function ProductDetails({ product }: { product: Product }) {
  const { data: products = [] } = usePublicProducts();
  const related = products
    .filter((p) => p.id !== product.id && p.category_id === product.category_id)
    .sort((a, b) => Number(isInStock(b)) - Number(isInStock(a)))
    .slice(0, 4);

  if (related.length === 0) return null;

  return (
    <section aria-labelledby="related-title" className="mt-16 sm:mt-24">
      <SectionHeader
        id="related-title"
        title="Dans le même rayon"
        action={product.category_id ? { label: 'Tout le rayon', to: `/catalog?category=${product.category_id}` } : undefined}
      />
      <ProductGrid>
        {related.map((p) => (
          <ProductTile key={p.id} product={p} />
        ))}
      </ProductGrid>
    </section>
  );
}
