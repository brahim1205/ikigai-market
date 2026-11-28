import SectionHeader from '../../../components/ui/SectionHeader';
import ProductTile, { ProductGrid, ProductTileSkeleton } from '../../../components/product/ProductTile';
import { usePublicProducts } from '../../../hooks/useCatalog';
import { isInStock, isNew, productDiscount, type PublicProduct } from '../../../lib/product';

/** Produits disponibles d'abord : une rangée pleine de « Épuisé » ne donne pas envie d'acheter. */
const inStockFirst = (a: PublicProduct, b: PublicProduct) => Number(isInStock(b)) - Number(isInStock(a));

function Section({
  id,
  title,
  subtitle,
  action,
  products,
  badge,
  priority,
}: {
  id: string;
  title: string;
  subtitle?: string;
  action?: { label: string; to: string };
  products: PublicProduct[];
  badge?: (p: PublicProduct) => string | undefined;
  priority?: boolean;
}) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby={id} className="mt-12 sm:mt-16">
      <SectionHeader id={id} title={title} subtitle={subtitle} action={action} />
      <ProductGrid>
        {products.map((p, i) => (
          <ProductTile key={p.id} product={p} badge={badge?.(p)} priority={priority && i < 4} />
        ))}
      </ProductGrid>
    </section>
  );
}

export default function ProductSections() {
  const { data: products = [], isLoading } = usePublicProducts();

  if (isLoading) {
    return (
      <section className="mt-12 sm:mt-16" aria-busy="true" aria-label="Chargement des produits">
        <div className="mb-6 h-7 w-48 animate-pulse rounded bg-gray-100" />
        <ProductGrid>
          {Array.from({ length: 8 }).map((_, i) => (
            <ProductTileSkeleton key={i} />
          ))}
        </ProductGrid>
      </section>
    );
  }

  const featured = products.filter((p) => p.is_featured).sort(inStockFirst).slice(0, 4);
  const featuredIds = new Set(featured.map((p) => p.id));

  const deals = products
    .filter((p) => productDiscount(p) && !featuredIds.has(p.id))
    .sort((a, b) => inStockFirst(a, b) || (productDiscount(b) ?? 0) - (productDiscount(a) ?? 0))
    .slice(0, 4);
  const shown = new Set([...featuredIds, ...deals.map((p) => p.id)]);

  const latest = products
    .filter((p) => !shown.has(p.id))
    .sort(
      (a, b) =>
        inStockFirst(a, b) || new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime()
    )
    .slice(0, 8);

  return (
    <>
      <Section
        id="featured-title"
        title="Notre sélection"
        subtitle="Les produits que l'équipe recommande en ce moment."
        products={featured}
        badge={() => 'Sélection'}
        priority
      />
      <Section
        id="deals-title"
        title="Bonnes affaires"
        subtitle="Prix réduits, dans la limite des stocks."
        action={{ label: 'Toutes les promotions', to: '/promotions' }}
        products={deals}
      />
      <Section
        id="latest-title"
        title="Arrivages récents"
        action={{ label: 'Voir le catalogue', to: '/catalog' }}
        products={latest}
        badge={(p) => (isNew(p) ? 'Nouveau' : undefined)}
      />
    </>
  );
}
