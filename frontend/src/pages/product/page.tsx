import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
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
      window.location.href = '/checkout';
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
        <SEOHead
          title="Chargement... - IKIGAÏ Market"
          description="Chargement du produit..."
          canonical={`${siteUrl}/product/${id}`}
        />
        <div className="min-h-screen bg-gray-50">
          <CommonNavbar />
          <div className="pt-16 sm:pt-20 lg:pt-24 max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-1/3 mb-8"></div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white rounded-lg h-96"></div>
                <div className="bg-white rounded-lg h-96"></div>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (!product) {
    return (
      <>
        <SEOHead
          title="Produit non trouvé - IKIGAÏ Market"
          description="Le produit demandé n'existe pas ou n'est plus disponible."
          canonical={`${siteUrl}/product/${id}`}
        />
        <div className="min-h-screen bg-gray-50">
          <CommonNavbar />
          <div className="pt-16 sm:pt-20 lg:pt-24 max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-10">
            <div className="text-center">
              <i className="ri-shopping-bag-3-line text-6xl text-gray-300 mb-4"></i>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">Produit non trouvé</h1>
              <p className="text-gray-600 mb-6">Le produit que vous recherchez n'existe pas ou n'est plus disponible.</p>
              <a href="/" className="inline-flex items-center gap-2 bg-brand text-white px-6 py-3 rounded-lg hover:bg-brand-hover transition-colors">
                <i className="ri-arrow-left-line"></i>
                Retour à l'accueil
              </a>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEOHead
        title={`${product.name} - IKIGAÏ Market | ${product.price.toLocaleString()} CFA`}
        description={product.description || `Achetez ${product.name} en ligne sur IKIGAÏ Market. Produit frais de qualité à ${product.price.toLocaleString()} CFA. Livraison rapide à domicile.`}
        keywords={`${product.name}, ${product.category?.name || ''}, produits frais, épicerie en ligne, acheter en ligne`}
        canonical={`${siteUrl}/product/${id}`}
        ogType="product"
        ogImage={product.image}
        schema={productSchema}
      />
      
      <div className="min-h-screen bg-gray-50">
        <CommonNavbar />

        {notification && (
          <div className="fixed top-20 sm:top-24 lg:top-28 right-3 sm:right-6 bg-brand text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg shadow-lg z-50 animate-slide-in-right max-w-xs sm:max-w-none">
            <div className="flex items-center gap-2 sm:gap-3">
              <i className="ri-check-line text-lg sm:text-xl"></i>
              <span className="font-medium text-sm sm:text-base">{notification}</span>
            </div>
          </div>
        )}

        <main className="pt-14 sm:pt-18 pb-12">
          <div className="px-3 sm:px-4 lg:px-8 max-w-7xl mx-auto py-5 sm:py-8">
            <nav className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm text-gray-600 mb-5 sm:mb-8 overflow-x-auto">
              <a href="/" className="hover:text-brand cursor-pointer whitespace-nowrap">Accueil</a>
              <i className="ri-arrow-right-s-line"></i>
              <a href={`/catalog?category=${product.category_id}`} className="hover:text-brand cursor-pointer whitespace-nowrap">{product.category?.name}</a>
              <i className="ri-arrow-right-s-line"></i>
              <span className="text-gray-800 font-medium whitespace-nowrap truncate">{product.name}</span>
            </nav>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 mb-10 sm:mb-16">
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
          </div>
        </main>

        <ProductDetails product={product} />

        <div className="bg-white py-12 sm:py-16 border-t border-gray-100">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-10">
              <ReviewList reviews={reviews} loading={reviewsLoading} />
              {id && <ReviewForm productId={id} isLoggedIn={!!user} onPublished={loadReviews} />}
            </div>
          </div>
        </div>

        <Footer />
      </div>
    </>
  );
}
