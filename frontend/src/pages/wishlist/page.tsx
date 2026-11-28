import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import CommonNavbar from '../../components/CommonNavbar';
import Footer from '../home/components/Footer';
import SEOHead from '../../components/SEOHead';
import ProductTile, { ProductGrid } from '../../components/product/ProductTile';
import { usePublicProducts } from '../../hooks/useCatalog';
import { useWishlistStore } from '../../store/useWishlistStore';
import type { PublicProduct } from '../../lib/product';

export default function WishlistPage() {
  const items = useWishlistStore((s) => s.items);
  const { data: products = [] } = usePublicProducts();

  // Prix et stock à jour depuis le catalogue ; à défaut, les infos enregistrées dans les favoris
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
    <>
      <SEOHead title="Mes favoris - IKIGAÏ Market" description="Vos produits favoris sur IKIGAÏ Market" />
      <CommonNavbar />

      <main id="contenu" className="site-container pt-6 sm:pt-10">
        <header className="mb-8">
          <h1 className="text-3xl font-bold sm:text-4xl">Mes favoris</h1>
          {favorites.length > 0 && (
            <p className="mt-2 text-sm text-gray-500">
              {favorites.length} produit{favorites.length > 1 ? 's' : ''}
            </p>
          )}
        </header>

        {favorites.length === 0 ? (
          <div className="rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-gray-900/5">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gray-100">
              <Heart className="h-7 w-7 text-gray-400" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-xl font-semibold">Aucun favori pour l’instant</h2>
            <p className="mt-1 text-sm text-gray-500">Touchez le cœur d’un produit pour le retrouver ici.</p>
            <Link
              to="/catalog"
              className="mt-6 inline-flex h-12 items-center rounded-full bg-gray-900 px-6 text-sm font-semibold text-white hover:bg-gray-800"
            >
              Voir le catalogue
            </Link>
          </div>
        ) : (
          <ProductGrid>
            {favorites.map((p) => (
              <ProductTile key={p.id} product={p} />
            ))}
          </ProductGrid>
        )}
      </main>

      <Footer />
    </>
  );
}
