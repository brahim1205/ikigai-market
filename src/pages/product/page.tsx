import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useCartStore } from '../../store/useCartStore';
import { useWishlistStore } from '../../store/useWishlistStore';
import { useAuthStore } from '../../store/useAuthStore';
import SEOHead from '../../components/SEOHead';
import CommonNavbar from '../../components/CommonNavbar';
import Footer from '../home/components/Footer';
import { reviewSchema } from '../../lib/validations';

// API utility functions
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://api.ikigaimarketsn.com/api/v1';

const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Erreur réseau' }));
    throw new Error(error.message || `Erreur ${response.status}`);
  }

  return response.json();
};

// Product interface
interface ProductVariant {
  id: number;
  color?: string;
  size?: string;
  weight?: string;
  price: number;
  stock: number;
  sku?: string;
}

interface Product {
  id: number;
  name: string;
  description?: string;
  price: number;
  original_price?: number;
  discount?: number;
  image: string;
  images?: Array<{
    id: number;
    path: string;
    is_main: boolean;
  }>;
  category?: {
    id: number;
    name: string;
  };
  category_id?: number;
  unit: string;
  stock: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  variants?: ProductVariant[];
  colors?: string[];
  sizes?: string[];
  weights?: string[];
}

interface ProductReview {
  id: string;
  rating: number;
  title?: string | null;
  comment?: string | null;
  is_verified?: boolean;
  created_at?: string;
  customer_name?: string | null;
}

export default function ProductPage() {
  const { id } = useParams();
  const { addItem } = useCartStore();
  const { isInWishlist, toggleItem } = useWishlistStore();
  const { user, accessToken } = useAuthStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [notification, setNotification] = useState<string | null>(null);
  const [stockError, setStockError] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    title: '',
    comment: '',
  });
  
  // Variant selection state
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedWeight, setSelectedWeight] = useState<string>('');
  
  // Check if product has variants
  const hasVariants = product && (
    (product.colors && Array.isArray(product.colors) && product.colors.length > 0) ||
    (product.sizes && Array.isArray(product.sizes) && product.sizes.length > 0) ||
    (product.weights && Array.isArray(product.weights) && product.weights.length > 0) ||
    (product.variants && Array.isArray(product.variants) && product.variants.length > 0)
  );
  
  // Get current price based on variant selection
  const currentPrice = product?.price || 0;
  const currentStock = product?.stock || 0;
  const averageRating = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;
  const ratingDistribution = [5, 4, 3, 2, 1].map((rating) => {
    const count = reviews.filter((review) => review.rating === rating).length;
    const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
    return { rating, count, percentage };
  });

  useEffect(() => {
    loadProduct();
  }, [id]);

  useEffect(() => {
    loadReviews();
  }, [id]);

  const loadProduct = async () => {
    if (!id) return;

    try {
      setLoading(true);
      const response = await apiRequest(`/products/public/${id}`);
      
      // Parse JSON string fields to arrays
      const productData = response.data;
      if (productData) {
        productData.colors = typeof productData.colors === 'string' ? JSON.parse(productData.colors || '[]') : productData.colors;
        productData.sizes = typeof productData.sizes === 'string' ? JSON.parse(productData.sizes || '[]') : productData.sizes;
        productData.weights = typeof productData.weights === 'string' ? JSON.parse(productData.weights || '[]') : productData.weights;
      }
      
      setProduct(productData);
    } catch (error) {
      // Error silently ignored;
      // Could show error state here
    } finally {
      setLoading(false);
    }
  };

  const loadReviews = async () => {
    if (!id) return;

    try {
      setReviewsLoading(true);
      const response = await apiRequest(`/products/public/${id}/reviews`);
      setReviews(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      setReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  };

  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://ikigaimarketsn.com';

  const productSchema = product ? {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || `${product.name} - Produit frais de qualité disponible chez IKIGAÏ Market`,
    image: product.image,
    brand: {
      '@type': 'Brand',
      name: 'IKIGAÏ Market'
    },
    offers: {
      '@type': 'Offer',
      url: `${siteUrl}/product/${id}`,
      priceCurrency: 'XOF',
      price: product.price,
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: 'IKIGAÏ Market'
      }
    }
  } : null;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  const handleAddToCart = async () => {
    if (!product) return;

    if (product.stock <= 0) {
      setStockError('Ce produit est en rupture de stock');
      return;
    }

    if (quantity > product.stock) {
      setStockError(`Stock insuffisant. Maximum disponible: ${product.stock}`);
      return;
    }

    setStockError(null);

    const productData = {
      product_id: product.id,
      product_name: product.name,
      product_price: product.price,
      product_image: product.image,
      product_category: product.category?.name || '',
      product_unit: product.unit,
      quantity: quantity,
      variant_color: selectedColor || undefined,
      variant_size: selectedSize || undefined,
      variant_weight: selectedWeight || undefined
    };

    try {
      await addItem(productData, quantity);
      setNotification(`${quantity} ${product.name} ajouté${quantity > 1 ? 's' : ''} au panier !`);
      setTimeout(() => setNotification(null), 3000);
    } catch (error) {
      setStockError('Erreur lors de l\'ajout au panier. Veuillez réessayer.');
      // Error silently ignored;
    }
  };

  const handleBuyNow = async () => {
    if (!product) return;

    // Ajouter au panier
    const productData = {
      product_id: product.id,
      product_name: product.name,
      product_price: product.price,
      product_image: product.image,
      product_category: product.category?.name || '',
      product_unit: product.unit,
      quantity: quantity,
      variant_color: selectedColor || undefined,
      variant_size: selectedSize || undefined,
      variant_weight: selectedWeight || undefined
    };

    await addItem(productData, quantity);

    // Rediriger vers la page de paiement
    window.location.href = '/checkout';
  };

  const handleQuantityChange = (delta: number) => {
    const newQuantity = quantity + delta;
    if (newQuantity >= 1 && newQuantity <= product.stock) {
      setQuantity(newQuantity);
    }
  };

  const toggleFavorite = async () => {
    if (!product) return;

    const productData = {
      product_id: product.id,
      product_name: product.name,
      product_price: product.price,
      product_image: product.image,
      product_category: product.category?.name || '',
      product_unit: product.unit,
    };

    await toggleItem(productData);
    const currentlyInWishlist = isInWishlist(product.id);
    setNotification(currentlyInWishlist ? 'Retiré des favoris' : 'Ajouté aux favoris !');
    setTimeout(() => setNotification(null), 3000);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!id) return;

    if (!user || !accessToken) {
      window.location.href = `/login?redirect=/product/${id}`;
      return;
    }

    setReviewError(null);
    setReviewSuccess(null);

    const validation = reviewSchema.safeParse({
      rating: reviewForm.rating,
      comment: reviewForm.comment,
    });

    if (!validation.success) {
      setReviewError(validation.error.issues[0]?.message || 'Avis invalide');
      return;
    }

    try {
      setReviewSubmitting(true);
      const response = await apiRequest(`/products/${id}/reviews`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          rating: reviewForm.rating,
          title: reviewForm.title.trim() || undefined,
          comment: reviewForm.comment.trim(),
        }),
      });

      setReviewSuccess(response.message || 'Avis publié avec succès');
      setReviewForm({
        rating: 5,
        title: '',
        comment: '',
      });
      await loadReviews();
    } catch (error: any) {
      setReviewError(error instanceof Error ? error.message : "Impossible d'enregistrer l'avis");
    } finally {
      setReviewSubmitting(false);
    }
  };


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
              <a href="/" className="inline-flex items-center gap-2 bg-[#FF6B35] text-white px-6 py-3 rounded-lg hover:bg-[#E56F03] transition-colors">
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
          <div className="fixed top-20 sm:top-24 lg:top-28 right-3 sm:right-6 bg-[#FF6B35] text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg shadow-lg z-50 animate-slide-in-right max-w-xs sm:max-w-none">
            <div className="flex items-center gap-2 sm:gap-3">
              <i className="ri-check-line text-lg sm:text-xl"></i>
              <span className="font-medium text-sm sm:text-base">{notification}</span>
            </div>
          </div>
        )}

        <main className="pt-14 sm:pt-18 pb-12">
          <div className="px-3 sm:px-4 lg:px-8 max-w-7xl mx-auto py-5 sm:py-8">
            <nav className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm text-gray-600 mb-5 sm:mb-8 overflow-x-auto">
              <a href="/" className="hover:text-[#FF6B35] cursor-pointer whitespace-nowrap">Accueil</a>
              <i className="ri-arrow-right-s-line"></i>
              <a href={`/catalog?category=${product.category_id}`} className="hover:text-[#FF6B35] cursor-pointer whitespace-nowrap">{product.category?.name}</a>
              <i className="ri-arrow-right-s-line"></i>
              <span className="text-gray-800 font-medium whitespace-nowrap truncate">{product.name}</span>
            </nav>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 mb-10 sm:mb-16">
              <div>
                <div className="bg-white rounded-lg sm:rounded-xl shadow-md overflow-hidden mb-3 sm:mb-4">
                  <div className="relative w-full h-64 sm:h-80 lg:h-[500px]">
                    {product.image ? (
                      <img
                        src={product.images && product.images[selectedImage] ? product.images[selectedImage].path : product.image}
                        alt={product.name}
                        className="w-full h-full object-contain bg-gray-50"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                        <i className="ri-image-line text-4xl text-gray-400"></i>
                      </div>
                    )}
                    {product.discount && product.discount > 0 && (
                      <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                        -{product.discount}%
                      </div>
                    )}
                  </div>
     
               </div>
                {product.images && product.images.length > 1 && (
                  <div className="grid grid-cols-4 gap-2 sm:gap-3">
                    {product.images.map((image, index: number) => (
                      <button
                        key={image.id}
                        onClick={() => setSelectedImage(index)}
                        className={`relative w-full h-16 sm:h-24 bg-white rounded-lg overflow-hidden cursor-pointer transition-all ${
                          selectedImage === index ? 'ring-2 ring-[#FF6B35]' : 'hover:ring-2 hover:ring-gray-300'
                        }`}
                      >
                        <img
                          src={image.path}
                          alt={`${product.name} ${index + 1}`}
                          className="w-full h-full object-cover object-top group-hover:brightness-110 transition-all duration-300"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-lg sm:rounded-xl shadow-md p-4 sm:p-6">
                <div className="flex items-start justify-between mb-3 sm:mb-4">
                  <div>
                    <h1 className="text-xl sm:text-3xl font-bold text-gray-800 mb-1 sm:mb-2">{product.name}</h1>
                    <p className="text-sm sm:text-base text-gray-600">{product.unit}</p>
                  </div>
                  <button
                    onClick={toggleFavorite}
                    className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-100 rounded-full flex items-center justify-center hover:bg-red-50 transition-colors cursor-pointer flex-shrink-0"
                  >
                    <i className={`${isInWishlist(product.id) ? 'ri-heart-fill text-red-500' : 'ri-heart-line text-gray-700'} text-xl sm:text-2xl`}></i>
                  </button>
                </div>


                <div className="border-t border-b border-gray-200 py-3 sm:py-4 mb-4 sm:mb-6">
                  <div className="flex items-baseline gap-2 sm:gap-3 mb-1 sm:mb-2">
                    <span className="text-2xl sm:text-4xl font-bold text-[#FF6B35]">{Math.round(product.price * 100) / 100} CFA</span>
                    {product.original_price && product.original_price > product.price && (
                      <span className="text-base sm:text-xl text-gray-400 line-through">{Math.round(product.original_price * 100) / 100} CFA</span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-gray-600">Prix au {product.unit}</p>
                </div>

                <div className="mb-4 sm:mb-6 bg-amber-50 border border-amber-100 rounded-xl p-3 sm:p-4">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, index) => (
                          <i
                            key={index}
                            className={`${
                              index < Math.round(averageRating)
                                ? 'ri-star-fill text-yellow-400'
                                : 'ri-star-line text-gray-300'
                            } text-lg`}
                          ></i>
                        ))}
                      </div>
                      <span className="font-semibold text-gray-800">
                        {reviews.length > 0 ? averageRating.toFixed(1) : 'N/A'}
                      </span>
                    </div>
                    <span className="text-sm text-gray-600">
                      {reviews.length > 0
                        ? `${reviews.length} avis client${reviews.length > 1 ? 's' : ''}`
                        : 'Pas encore d’avis'}
                    </span>
                  </div>

                  {reviews.length > 0 ? (
                    <div className="mt-4 space-y-2">
                      {ratingDistribution.map((item) => (
                        <div key={item.rating} className="flex items-center gap-3">
                          <div className="flex items-center gap-1 w-16 text-sm text-gray-700">
                            <span>{item.rating}</span>
                            <i className="ri-star-fill text-yellow-400 text-sm"></i>
                          </div>
                          <div className="flex-1 h-2.5 bg-white/80 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#FF6B35] rounded-full transition-all duration-500"
                              style={{ width: `${item.percentage}%` }}
                            />
                          </div>
                          <span className="w-8 text-right text-xs text-gray-600">
                            {item.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="mb-4 sm:mb-6">
                  <div className="flex items-center gap-2 mb-3 sm:mb-4">
                    <i className="ri-checkbox-circle-fill text-green-500 text-lg sm:text-xl"></i>
                    <span className="text-green-600 font-medium text-sm sm:text-base">En stock ({product.stock} disponibles)</span>
                  </div>

                  <div className="flex items-center gap-2 mb-2 text-sm sm:text-base">
                    <i className="ri-truck-line text-[#FF6B35] text-lg sm:text-xl"></i>
                    <span className="text-gray-700">Livraison disponible</span>
                  </div>

                  <div className="flex items-center gap-2 text-sm sm:text-base">
                    <i className="ri-time-line text-[#FF6B35] text-lg sm:text-xl"></i>
                    <span className="text-gray-700">Livraison sous 24-48h</span>
                  </div>
                </div>

                {/* Variant Selection */}
                {hasVariants && (
                  <div className="mb-4 sm:mb-6">
                    {/* Couleurs */}
                    {product.colors && Array.isArray(product.colors) && product.colors.length > 0 && (
                      <div className="mb-4">
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                          Couleur
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {product.colors.map((color: string) => (
                            <button
                              key={color}
                              onClick={() => setSelectedColor(color)}
                              className={`px-3 py-1.5 text-xs sm:text-sm rounded-full border transition-all cursor-pointer ${
                                selectedColor === color
                                  ? 'bg-[#FF6B35] text-white border-[#FF6B35]'
                                  : 'bg-white text-gray-700 border-gray-300 hover:border-[#FF6B35]'
                              }`}
                            >
                              {color}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Tailles */}
                    {product.sizes && Array.isArray(product.sizes) && product.sizes.length > 0 && (
                      <div className="mb-4">
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                          Taille
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {product.sizes.map((size: string) => (
                            <button
                              key={size}
                              onClick={() => setSelectedSize(size)}
                              className={`px-3 py-1.5 text-xs sm:text-sm rounded-full border transition-all cursor-pointer ${
                                selectedSize === size
                                  ? 'bg-blue-500 text-white border-blue-500'
                                  : 'bg-white text-gray-700 border-gray-300 hover:border-blue-500'
                              }`}
                            >
                              {size}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Poids */}
                    {product.weights && Array.isArray(product.weights) && product.weights.length > 0 && (
                      <div className="mb-4">
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                          Poids
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {product.weights.map((weight: string) => (
                            <button
                              key={weight}
                              onClick={() => setSelectedWeight(weight)}
                              className={`px-3 py-1.5 text-xs sm:text-sm rounded-full border transition-all cursor-pointer ${
                                selectedWeight === weight
                                  ? 'bg-green-500 text-white border-green-500'
                                  : 'bg-white text-gray-700 border-gray-300 hover:border-green-500'
                              }`}
                            >
                              {weight}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="mb-4 sm:mb-6">
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Quantité</label>
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="flex items-center border border-gray-300 rounded-lg">
                      <button
                        onClick={() => handleQuantityChange(-1)}
                        disabled={quantity <= 1}
                        className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                      >
                        <i className="ri-subtract-line text-lg sm:text-xl"></i>
                      </button>
                      <input
                        type="text"
                        value={quantity}
                        readOnly
                        className="w-12 sm:w-16 h-9 sm:h-10 text-center border-x border-gray-300 font-semibold text-sm sm:text-base"
                      />
                      <button
                        onClick={() => handleQuantityChange(1)}
                        disabled={quantity >= product.stock}
                        className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                      >
                        <i className="ri-add-line text-lg sm:text-xl"></i>
                      </button>
                    </div>
                    <span className="text-xs sm:text-sm text-gray-600">Max: {product.stock}</span>
                  </div>
                </div>

                {stockError && (
                  <div className="mb-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex items-center justify-between">
                      <p className="text-red-600 text-sm">{stockError}</p>
                      {stockError.includes('Erreur') && (
                        <button
                          onClick={handleAddToCart}
                          className="ml-2 px-3 py-1 bg-red-100 text-red-700 text-sm rounded hover:bg-red-200 transition-colors cursor-pointer"
                        >
                          <i className="ri-refresh-line mr-1"></i>
                          Réessayer
                        </button>
                      )}
                    </div>
                  </div>
                )}
                <button
                  onClick={handleAddToCart}
                  disabled={product.stock <= 0}
                  className="w-full bg-[#FF6B35] text-white py-3 sm:py-4 rounded-lg hover:bg-[#E56F03] disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-semibold text-sm sm:text-lg mb-2 sm:mb-3 cursor-pointer whitespace-nowrap"
                >
                  <i className="ri-shopping-cart-line mr-1 sm:mr-2"></i>
                  <span className="hidden sm:inline">
                    {product.stock <= 0 ? 'Rupture de stock' : `Ajouter au panier - ${(product.price * quantity).toLocaleString()} CFA`}
                  </span>
                  <span className="sm:hidden">
                    {product.stock <= 0 ? 'Rupture de stock' : `Ajouter - ${(product.price * quantity).toLocaleString()} CFA`}
                  </span>
                </button>

                <button 
                  onClick={handleBuyNow}
                  className="w-full bg-gray-100 text-gray-800 py-3 sm:py-4 rounded-lg hover:bg-gray-200 transition-colors font-semibold cursor-pointer whitespace-nowrap text-sm sm:text-base"
                >
                  <i className="ri-flashlight-line mr-1 sm:mr-2"></i>
                  Acheter maintenant
                </button>
              </div>
            </div>

          </div>
        </main>

        {/* Description - Affichée en premier */}
        {product.description && (
          <div className="bg-white py-12 sm:py-16 border-t border-gray-100">
            <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
              <div className="max-w-4xl mx-auto">
                <div className="text-center mb-8 sm:mb-10">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-purple-500 to-purple-600 rounded-2xl mb-4 shadow-lg">
                    <i className="ri-file-text-line text-white text-2xl"></i>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-3">
                    Description du produit
                  </h2>
                  <p className="text-gray-600 text-sm sm:text-base max-w-2xl mx-auto">
                    Voici les caractéristiques détaillées de ce produit
                  </p>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-white rounded-2xl p-6 sm:p-8 shadow-lg border border-purple-100">
                  <p className="text-gray-700 leading-relaxed text-base sm:text-lg">{product.description}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Product Details Section */}
        <div className="bg-gradient-to-br from-[#FF6B35]/5 via-white to-[#FF6B35]/5 py-12 sm:py-16 border-t border-[#FF6B35]/10">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
            <div className="text-center mb-8 sm:mb-10">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-[#FF6B35] to-[#E56F03] rounded-2xl mb-4 shadow-lg">
                <i className="ri-information-line text-white text-2xl"></i>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-3">
                Détails du produit
              </h2>
              <p className="text-gray-600 text-sm sm:text-base max-w-2xl mx-auto">
                Découvrez toutes les informations importantes sur ce produit
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {/* Product Info Card */}
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-[#FF6B35]/10 rounded-xl flex items-center justify-center">
                    <i className="ri-shopping-bag-3-line text-[#FF6B35] text-xl"></i>
                  </div>
                  <h3 className="text-lg font-bold text-gray-800">Informations</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Prix unitaire</span>
                    <span className="font-semibold text-[#FF6B35]">{product.price.toLocaleString()} CFA</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Stock disponible</span>
                    <span className="font-semibold text-green-600">{product.stock}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Catégorie</span>
                    <span className="font-semibold">{product.category?.name}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Unité de vente</span>
                    <span className="font-semibold">{product.unit}</span>
                  </div>
                </div>
              </div>

              {/* Delivery Info Card */}
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
                    <i className="ri-truck-line text-blue-500 text-xl"></i>
                  </div>
                  <h3 className="text-lg font-bold text-gray-800">Livraison</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <i className="ri-check-line text-green-500"></i>
                    <span className="text-sm text-gray-700">Service de livraison disponible</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <i className="ri-check-line text-green-500"></i>
                    <span className="text-sm text-gray-700">Livraison sous 24-48h</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <i className="ri-check-line text-green-500"></i>
                    <span className="text-sm text-gray-700">Zone de livraison: Dakar et environs</span>
                  </div>
                </div>
              </div>

              {/* Quality Assurance Card */}
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center">
                    <i className="ri-shield-check-line text-green-500 text-xl"></i>
                  </div>
                  <h3 className="text-lg font-bold text-gray-800">Qualité</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <i className="ri-check-line text-green-500"></i>
                    <span className="text-sm text-gray-700">Produits frais et de qualité</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <i className="ri-check-line text-green-500"></i>
                    <span className="text-sm text-gray-700">Contrôle qualité rigoureux</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <i className="ri-check-line text-green-500"></i>
                    <span className="text-sm text-gray-700">Agriculture durable</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        <div className="bg-white py-12 sm:py-16 border-t border-gray-100">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-10">
              <div>
                <div className="mb-6">
                  <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-2">
                    Avis clients
                  </h2>
                  <p className="text-gray-600 text-sm sm:text-base">
                    Consultez les retours d'expérience sur ce produit.
                  </p>
                </div>

                <div className="space-y-4">
                  {reviewsLoading ? (
                    Array.from({ length: 3 }).map((_, index) => (
                      <div key={index} className="bg-gray-50 border border-gray-100 rounded-2xl p-5 animate-pulse">
                        <div className="flex gap-1 mb-3">
                          {Array.from({ length: 5 }).map((__, starIndex) => (
                            <div key={starIndex} className="w-4 h-4 bg-gray-200 rounded-full" />
                          ))}
                        </div>
                        <div className="space-y-2">
                          <div className="h-4 bg-gray-200 rounded w-2/3" />
                          <div className="h-4 bg-gray-200 rounded w-full" />
                          <div className="h-4 bg-gray-200 rounded w-5/6" />
                        </div>
                      </div>
                    ))
                  ) : reviews.length === 0 ? (
                    <div className="bg-gray-50 border border-dashed border-gray-200 rounded-2xl p-6 text-center">
                      <i className="ri-chat-1-line text-3xl text-gray-300 mb-3"></i>
                      <p className="text-gray-600">Aucun avis pour le moment. Soyez le premier à donner votre avis.</p>
                    </div>
                  ) : (
                    reviews.map((review) => (
                      <article key={review.id} className="bg-gray-50 border border-gray-100 rounded-2xl p-5">
                        <div className="flex items-center justify-between gap-4 mb-3">
                          <div>
                            <p className="font-semibold text-gray-800">{review.customer_name || 'Client IKIGAÏ'}</p>
                            <p className="text-xs text-gray-500">
                              {review.created_at
                                ? new Date(review.created_at).toLocaleDateString('fr-FR')
                                : 'Avis récent'}
                              {review.is_verified ? ' • Achat vérifié' : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, index) => (
                              <i
                                key={index}
                                className={`${index < review.rating ? 'ri-star-fill text-yellow-400' : 'ri-star-line text-gray-300'} text-base`}
                              ></i>
                            ))}
                          </div>
                        </div>

                        {review.title ? (
                          <h3 className="font-medium text-[#FF6B35] mb-2">{review.title}</h3>
                        ) : null}
                        <p className="text-gray-700 leading-relaxed">{review.comment}</p>
                      </article>
                    ))
                  )}
                </div>
              </div>

              <div>
                <div className="mb-6">
                  <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-2">
                    Donnez votre avis
                  </h2>
                  <p className="text-gray-600 text-sm sm:text-base">
                    Partagez votre expérience après votre achat.
                  </p>
                </div>

                <form onSubmit={handleSubmitReview} className="bg-gray-50 border border-gray-100 rounded-2xl p-5 sm:p-6 space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Votre note</label>
                    <div className="flex items-center gap-2">
                      {Array.from({ length: 5 }).map((_, index) => {
                        const value = index + 1;
                        return (
                          <button
                            key={value}
                            type="button"
                            onClick={() => setReviewForm((prev) => ({ ...prev, rating: value }))}
                            className="cursor-pointer"
                          >
                            <i
                              className={`${value <= reviewForm.rating ? 'ri-star-fill text-yellow-400' : 'ri-star-line text-gray-300'} text-2xl`}
                            ></i>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Titre</label>
                    <input
                      type="text"
                      value={reviewForm.title}
                      onChange={(e) => setReviewForm((prev) => ({ ...prev, title: e.target.value }))}
                      placeholder="Résumé de votre avis"
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B35]/20 focus:border-[#FF6B35]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Commentaire</label>
                    <textarea
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm((prev) => ({ ...prev, comment: e.target.value }))}
                      placeholder="Décrivez votre expérience avec ce produit"
                      rows={5}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B35]/20 focus:border-[#FF6B35] resize-none"
                    />
                  </div>

                  {reviewError ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      {reviewError}
                    </div>
                  ) : null}

                  {reviewSuccess ? (
                    <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                      {reviewSuccess}
                    </div>
                  ) : null}

                  {!user ? (
                    <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-700">
                      Connectez-vous pour laisser un avis sur ce produit.
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="w-full bg-[#FF6B35] text-white py-3 rounded-xl hover:bg-[#E56F03] transition-colors font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {reviewSubmitting ? "Publication en cours..." : "Publier mon avis"}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>

        <Footer />
      </div>
    </>
  );
}
