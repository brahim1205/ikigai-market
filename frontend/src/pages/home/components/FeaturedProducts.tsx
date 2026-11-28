import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { type Product } from '../../../lib/types';
import { useWishlistStore } from '../../../store/useWishlistStore';
import { useCartStore } from '../../../store/useCartStore';
import { useAuthStore } from '../../../store/useAuthStore';
import { SkeletonProductCard } from '../../../components/ui/Skeleton';
import { formatPricePerUnit } from '../../../lib/intl';
import { API_CONFIG } from '../../../lib/apiConfig';
import { Star, Heart, ShoppingCart } from 'lucide-react';

const API_BASE = API_CONFIG.BASE_URL;

const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      ...(!(options.body instanceof FormData) && { 'Content-Type': 'application/json' }),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Erreur réseau' }));
    throw new Error(error.message || `Erreur ${response.status}`);
  }

  return response.json();
};

export default function FeaturedProducts() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { toggleItem, isInWishlist } = useWishlistStore();
  const { addItem } = useCartStore();
  const { user } = useAuthStore();

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const response = await apiRequest('/products/public');
      const featuredProducts = (response.data || [])
        .filter((product: Product) => product.is_active && product.is_featured)
        .slice(0, 10);
      setProducts(featuredProducts);
    } catch (err) {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async (productId: number) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    if (!user) {
      navigate('/login');
      return;
    }

    try {
      await toggleItem({
        product_id: product.id,
        product_name: product.name,
        product_price: parseFloat(product.price?.toString() || '0'),
        product_image: product.image || '',
        product_category: (product.category as any)?.name || (product.category as string) || '',
        product_unit: product.unit,
      });
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  };

  const handleAddToCart = async (product: Product) => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (product.stock <= 0) {
      console.warn('Produit en rupture de stock');
      return;
    }

    try {
      await addItem({
        product_id: product.id,
        product_name: product.name,
        product_price: parseFloat(product.price?.toString() || '0'),
        product_image: product.image || '',
        product_category: (product.category as any)?.name || (product.category as string) || '',
        product_unit: product.unit,
      });
    } catch (error) {
      console.error('Error adding to cart:', error);
    }
  };

  if (loading) {
    return (
      <section className="mb-8 sm:mb-12">
        <div className="flex items-center justify-between mb-6 sm:mb-8">
          <div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1 sm:mb-2">
              Produits en Vedette
            </h2>
            <p className="text-xs sm:text-sm text-gray-600">Découvrez nos meilleures sélection</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-4 gap-2 sm:gap-3 lg:gap-4">
          {[...Array(6)].map((_, i) => (
            <SkeletonProductCard key={i} />
          ))}
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="mb-8 sm:mb-12">
      <div className="flex items-center justify-between mb-6 sm:mb-8">
        <div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1 sm:mb-2 flex items-center gap-2">
            <Star className="text-yellow-500 fill-yellow-500 w-6 h-6" />
            Produits en Vedette
          </h2>
          <p className="text-xs sm:text-sm text-gray-600">Découvrez nos meilleures sélection</p>
        </div>
      </div>

      <div className={`grid gap-2 sm:gap-3 lg:gap-4 ${products.length <= 4 ? 'max-w-fit mx-auto' : ''} ${products.length <= 4 ? 'grid-cols-2 sm:grid-cols-4 justify-items-center' : 'grid-cols-2 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-4'}`}>
        {products.map((product) => (
          <div
            key={product.id}
            className="bg-white rounded-lg sm:rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group"
          >
            <a href={`/products/${product.id}`} className="block">
              <div className="relative">
                <div className="absolute top-2 left-2 bg-yellow-500 text-white px-2 py-1 rounded-full text-xs sm:text-sm font-bold z-10 flex items-center gap-1">
                  <Star className="w-3 h-3 fill-white" />
                  Vedette
                </div>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleToggleFavorite(product.id);
                  }}
                  className="absolute top-2 right-2 z-10 p-1.5 sm:p-2 rounded-full bg-white/90 hover:bg-white shadow-md transition-all"
                  aria-label="Ajouter aux favoris"
                >
                  <Heart
                    className={`w-4 h-4 sm:w-5 sm:h-5 ${
                      isInWishlist(product.id) ? 'text-red-500 fill-red-500' : 'text-gray-400'
                    }`}
                  />
                </button>
                <div className="aspect-square bg-gray-100 overflow-hidden">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      <ShoppingCart className="w-8 h-8" />
                    </div>
                  )}
                </div>
              </div>
              <div className="p-2 sm:p-3">
                <p className="text-xs text-gray-500 mb-1 line-clamp-1">
                  {(product.category as any)?.name || (product.category as string) || 'Catégorie'}
                </p>
                <h3 className="font-semibold text-gray-800 text-sm sm:text-base mb-1 line-clamp-1">
                  {product.name}
                </h3>
                <div className="flex flex-col">
                  <span className="font-bold text-orange-600 text-sm sm:text-base">
                    {formatPricePerUnit(parseFloat(product.price?.toString() || '0'), product.unit)}
                  </span>
                  {product.original_price && (
                    <span className="text-xs text-gray-400 line-through">
                      {formatPricePerUnit(parseFloat(product.original_price.toString()), product.unit)}
                    </span>
                  )}
                </div>
              </div>
            </a>
            <div className="px-2 sm:px-3 pb-2 sm:pb-3">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleAddToCart(product);
                }}
                disabled={product.stock <= 0}
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white text-xs sm:text-sm font-medium py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                aria-label="Ajouter au panier"
              >
                <ShoppingCart className="w-4 h-4" />
                {product.stock > 0 ? 'Ajouter' : 'Rupture'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
