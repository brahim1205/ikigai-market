import { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useCartStore } from '../../store/useCartStore';
import { useWishlistStore } from '../../store/useWishlistStore';
import { useAuthStore } from '../../store/useAuthStore';
import SEOHead from '../../components/SEOHead';
import CommonNavbar from '../../components/CommonNavbar';
import Footer from '../home/components/Footer';
import { parseOptions, publicGet, type Product, type ProductReview } from './types';
import ProductGallery from './components/ProductGallery';
import PurchasePanel, { type PurchaseSelection } from './components/PurchasePanel';
import ProductDetails from './components/ProductDetails';
import ReviewList from './components/ReviewList';
import ReviewForm from './components/ReviewForm';

const siteUrl = import.meta.env.VITE_SITE_URL || 'https://ikigaimarketsn.com';

export default function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCartStore();
  const { isInWishlist, toggleItem } = useWishlistStore();
  const { user } = useAuthStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [notification, setNotification] = useState<string | null>(null);
  const [stockError, setStockError] = useState<string | null>(null);

  const notify = (message: string) => {
    setNotification(message);
    setTimeout(() => setNotification(null), 3000);
  };

  const loadReviews = useCallback(async () => {
    if (!id) return;
    try {
      setReviewsLoading(true);
      const response = await publicGet<{ data?: ProductReview[] }>(`/products/public/${id}/reviews`);
      setReviews(Array.isArray(response.data) ? response.data : []);
    } catch {
      setReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;
    window.scrollTo(0, 0);
    setLoading(true);
    publicGet<{ data?: Product }>(`/products/public/${id}`)
      .then((response) => {
        const data = response.data;
        setProduct(
          data
            ? {
                ...data,
                colors: parseOptions(data.colors),
                sizes: parseOptions(data.sizes),
                weights: parseOptions(data.weights),
              }
            : null
        );
      })
      .catch((error) => {
        console.error('Erreur chargement produit:', error);
        setProduct(null);
      })
      .finally(() => setLoading(false));
    loadReviews();
  }, [id, loadReviews]);

  const toCartItem = (p: Product, selection: PurchaseSelection) => ({
    product_id: p.id,
    product_name: p.name,
    product_price: p.price,
    product_image: p.image,
    product_category: p.category?.name || '',
    product_unit: p.unit,
    quantity: selection.quantity,
    variant_color: selection.variant_color,
    variant_size: selection.variant_size,
    variant_weight: selection.variant_weight,
  });

  /** Vérifie le stock et ajoute au panier. Renvoie true si l'ajout a réussi. */
  const addToCart = async (selection: PurchaseSelection): Promise<boolean> => {
    if (!product) return false;
    if (product.stock <= 0) {
      setStockError('Ce produit est en rupture de stock');
      return false;
    }
    if (selection.quantity > product.stock) {
      setStockError(`Stock insuffisant. Maximum disponible: ${product.stock}`);
      return false;
    }
    setStockError(null);
    try {
      await addItem(toCartItem(product, selection), selection.quantity);
      return true;
    } catch {
      setStockError("Erreur lors de l'ajout au panier. Veuillez réessayer.");
      return false;
    }
  };

  const handleAddToCart = async (selection: PurchaseSelection) => {
    if (product && (await addToCart(selection))) {
      notify(`${selection.quantity} ${product.name} ajouté${selection.quantity > 1 ? 's' : ''} au panier !`);
    }
  };

  const handleBuyNow = async (selection: PurchaseSelection) => {
    if (await addToCart(selection)) {
      navigate('/checkout');
    }
  };

  const toggleFavorite = async () => {
    if (!product) return;
    const wasInWishlist = isInWishlist(product.id);
    await toggleItem({
      product_id: product.id,
      product_name: product.name,
      product_price: product.price,
      product_image: product.image,
      product_category: product.category?.name || '',
      product_unit: product.unit,
    });
    notify(wasInWishlist ? 'Retiré des favoris' : 'Ajouté aux favoris !');
  };

  const productSchema = product
    ? {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        description:
          product.description || `${product.name} - Produit frais de qualité disponible chez IKIGAÏ Market`,
        image: product.image,
        brand: { '@type': 'Brand', name: 'IKIGAÏ Market' },
        offers: {
          '@type': 'Offer',
          url: `${siteUrl}/product/${id}`,
          priceCurrency: 'XOF',
          price: product.price,
          availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          seller: { '@type': 'Organization', name: 'IKIGAÏ Market' },
        },
      }
    : null;

  if (loading) {
    return (
      <>
        <SEOHead title="Chargement… - IKIGAÏ Market" description="Chargement du produit" canonical={`${siteUrl}/product/${id}`} />
        <CommonNavbar />
        <main id="contenu" className="site-container pt-6 sm:pt-10" aria-busy="true">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-14">
            <div className="aspect-square animate-pulse rounded-3xl bg-gray-100" />
            <div className="space-y-4">
              <div className="h-4 w-24 animate-pulse rounded bg-gray-100" />
              <div className="h-10 w-2/3 animate-pulse rounded bg-gray-100" />
              <div className="h-8 w-40 animate-pulse rounded bg-gray-100" />
            </div>
          </div>
        </main>
      </>
    );
  }

  if (!product) {
    return (
      <>
        <SEOHead
          title="Produit introuvable - IKIGAÏ Market"
          description="Le produit demandé n'existe pas ou n'est plus disponible."
          canonical={`${siteUrl}/product/${id}`}
        />
        <CommonNavbar />
        <main id="contenu" className="site-container py-20 text-center">
          <h1 className="text-2xl font-bold">Produit introuvable</h1>
          <p className="mt-2 text-gray-500">Ce produit n'existe pas ou n'est plus en vente.</p>
          <Link
            to="/catalog"
            className="mt-6 inline-flex h-11 items-center rounded-full bg-gray-900 px-6 text-sm font-semibold text-white hover:bg-gray-800"
          >
            Retour au catalogue
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <SEOHead
        title={`${product.name} - IKIGAÏ Market`}
        description={product.description || `Achetez ${product.name} en ligne sur IKIGAÏ Market, livré chez vous à Dakar.`}
        keywords={`${product.name}, ${product.category?.name || ''}, produits frais, épicerie en ligne`}
        canonical={`${siteUrl}/product/${id}`}
        ogType="product"
        ogImage={product.image}
        schema={productSchema}
      />

      <CommonNavbar />

      {notification && (
        <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-gray-900 px-5 py-3 text-sm font-medium text-white shadow-pop">
          {notification}
        </div>
      )}

      <main id="contenu" className="site-container pt-4 sm:pt-8">
        <nav aria-label="Fil d'Ariane" className="mb-6 text-sm text-gray-500">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link to="/" className="hover:text-gray-900">Accueil</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link to="/catalog" className="hover:text-gray-900">Catalogue</Link></li>
            <li aria-hidden="true">/</li>
            <li className="truncate font-medium text-gray-900" aria-current="page">{product.name}</li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-14">
          <ProductGallery key={product.id} product={product} />
          <PurchasePanel
            key={`purchase-${product.id}`}
            product={product}
            reviews={reviews}
            inWishlist={isInWishlist(product.id)}
            stockError={stockError}
            onToggleFavorite={toggleFavorite}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
          />
        </div>

        <ProductDetails product={product} />

        <section id="avis" aria-label="Avis clients" className="mt-16 grid gap-10 border-t border-gray-200 pt-12 sm:mt-24 lg:grid-cols-2">
          <ReviewList reviews={reviews} loading={reviewsLoading} />
          {id && <ReviewForm productId={id} isLoggedIn={!!user} onPublished={loadReviews} />}
        </section>
      </main>

      <Footer />
    </>
  );
}
