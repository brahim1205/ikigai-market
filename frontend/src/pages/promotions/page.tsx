import { Navigate, Link, useSearchParams } from 'react-router-dom';
import { Tag } from 'lucide-react';
import CommonNavbar from '../../components/CommonNavbar';
import Footer from '../home/components/Footer';
import SEOHead from '../../components/SEOHead';
import ProductTile, { ProductGrid, ProductTileSkeleton } from '../../components/product/ProductTile';
import { usePublicProducts } from '../../hooks/useCatalog';
import { isInStock, productDiscount } from '../../lib/product';

export default function Promotions() {
  const [params] = useSearchParams();
  const { data: products = [], isLoading } = usePublicProducts();

  // Anciens liens de recherche (/promotions?search=…) : la recherche vit désormais dans le catalogue
  const legacySearch = params.get('search');
  if (legacySearch) return <Navigate to={`/catalog?q=${encodeURIComponent(legacySearch)}`} replace />;

  const deals = products
    .filter((p) => productDiscount(p))
    .sort(
      (a, b) =>
        Number(isInStock(b)) - Number(isInStock(a)) || (productDiscount(b) ?? 0) - (productDiscount(a) ?? 0)
    );

  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://ikigaimarketsn.com';

  return (
    <>
      <SEOHead
        title="Promotions - IKIGAÏ Market"
        description="Les produits en promotion chez IKIGAÏ Market, dans la limite des stocks."
        canonical={`${siteUrl}/promotions`}
        schema={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Promotions - IKIGAÏ Market',
          url: `${siteUrl}/promotions`,
        }}
      />
      <CommonNavbar />

      <main id="contenu" className="site-container pt-6 sm:pt-10">
        <header className="mb-8">
          <h1 className="text-3xl font-bold sm:text-4xl">Promotions</h1>
          <p className="mt-2 text-gray-500">Prix réduits, dans la limite des stocks.</p>
        </header>

        {isLoading ? (
          <ProductGrid>
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductTileSkeleton key={i} />
            ))}
          </ProductGrid>
        ) : deals.length === 0 ? (
          <div className="rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-gray-900/5">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gray-100">
              <Tag className="h-7 w-7 text-gray-400" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-xl font-semibold">Pas de promotion en ce moment</h2>
            <p className="mt-1 text-sm text-gray-500">Revenez bientôt, ou inscrivez-vous à la newsletter depuis l’accueil.</p>
            <Link
              to="/catalog"
              className="mt-6 inline-flex h-12 items-center rounded-full bg-gray-900 px-6 text-sm font-semibold text-white hover:bg-gray-800"
            >
              Voir le catalogue
            </Link>
          </div>
        ) : (
          <ProductGrid>
            {deals.map((p, i) => (
              <ProductTile key={p.id} product={p} priority={i < 4} />
            ))}
          </ProductGrid>
        )}
      </main>

      <Footer />
    </>
  );
}
