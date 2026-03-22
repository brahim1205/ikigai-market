import { useState, useEffect } from 'react';
import { type Product } from '../../../lib/data';
import { useWishlistStore } from '../../../store/useWishlistStore';
import { useCartStore } from '../../../store/useCartStore';
import { useAuthStore } from '../../../store/useAuthStore';
import { SkeletonProductCard } from '../../../components/ui/Skeleton';
import { Clock, Tag, Heart, ShoppingCart } from 'lucide-react';

// API utility functions
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:3000/api/v1';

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

export default function DailyDeals() {
  const [deals, setDeals] = useState<Product[]>([]);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [stockErrors, setStockErrors] = useState<Record<number, string>>({});
  const { toggleItem, isInWishlist } = useWishlistStore();
  const { addItem } = useCartStore();
  const { user } = useAuthStore();

  useEffect(() => {
    loadDeals();
  }, []);

  const loadDeals = async () => {
    try {
      // Fetch products from API
      const response = await apiRequest('/products/public');
      const allProducts = response.data || [];

      // Filter products with discount and active
      const dealsData = allProducts
        .filter((product: Product) => {
          const discount = parseFloat(product.discount?.toString() || '0');
          return product.is_active && discount > 0;
        })
        .sort((a: Product, b: Product) => (parseFloat((b.discount as any)?.toString() || '0')) - (parseFloat((a.discount as any)?.toString() || '0')))
        .slice(0, 32);

      // Fetch featured products (one per category)
      try {
        const featuredResponse = await apiRequest('/products/one-per-category');
        setRecentProducts(featuredResponse.data || []);
      } catch (error) {
        // Fallback to recent products if featured endpoint fails
        const recentData = allProducts
          .filter((product: Product) => product.is_active)
          .sort((a: Product, b: Product) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          .slice(0, 32);
        setRecentProducts(recentData);
      }

      setDeals(dealsData);
    } catch (err) {
      setDeals([]);
      setRecentProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async (productId: number) => {
    // Chercher dans deals et recentProducts
    const product = deals.find(d => d.id === productId) || recentProducts.find(p => p.id === productId);
    if (!product) return;

    await toggleItem({
      product_id: product.id,
      product_name: product.name,
      product_price: product.price,
      product_image: product.image,
      product_category: product.category,
    });
  };

  const handleAddToCart = async (product: Product) => {
    if (product.stock <= 0) {
      setStockErrors(prev => ({
        ...prev,
        [product.id]: 'Ce produit est en rupture de stock'
      }));
      return;
    }

    // Clear any previous error for this product
    setStockErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[product.id];
      return newErrors;
    });

    try {
      await addItem({
        product_id: product.id,
        product_name: product.name,
        product_price: product.price,
        product_image: product.image,
        product_category: (product.category as any)?.name || (product.category as string) || '',
        product_unit: product.unit,
      });
    } catch (error) {
      setStockErrors(prev => ({
        ...prev,
        [product.id]: 'Erreur lors de l\'ajout au panier. Veuillez réessayer.'
      }));
      // Error silently ignored;
    }
  };

  if (loading) {
    return (
      <section className="mb-8 sm:mb-12">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 sm:mb-6 gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1 sm:mb-2">
              Offres du jour
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 hidden sm:block">Ne manquez pas ces promotions exceptionnelles !</p>
          </div>
          <div className="flex items-center gap-2 bg-orange-500 text-white px-3 sm:px-4 py-2 sm:py-3 rounded-lg shadow-lg">
            <Clock className="text-lg sm:text-xl" />
            <span className="font-bold text-sm sm:text-base">Offres limitées</span>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 lg:gap-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <SkeletonProductCard key={index} />
          ))}
        </div>
  
        {/* Section Produits Récents */}
        <section className="mt-8 sm:mt-12">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 sm:mb-6 gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1 sm:mb-2">
                Produits Vedettes
              </h2>
              <p className="text-xs sm:text-sm text-gray-600">Découvrez nos dernières nouveautés</p>
            </div>
  
            <div className="flex items-center gap-2 bg-green-600 text-white px-3 sm:px-4 py-2 sm:py-3 rounded-lg shadow-lg">
              <i className="ri-time-line text-lg sm:text-xl" />
              <span className="font-bold text-sm sm:text-base">Nouveautés</span>
            </div>
          </div>
  
          {recentProducts.length === 0 ? (
            <div className="text-center py-16 bg-green-50 rounded-xl border-2 border-dashed border-green-200">
              <div className="max-w-md mx-auto">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <i className="ri-shopping-bag-3-line text-3xl text-green-600"></i>
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-gray-800 mb-3">
                  Produits en préparation
                </h3>
                <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                  Nos nouveaux produits arrivent bientôt ! Restez à l'affût des dernières tendances.
                </p>
                <div className="mt-6 flex items-center justify-center gap-2 text-green-600">
                  <i className="ri-refresh-line text-xl"></i>
                  <span className="font-medium">Bientôt disponible</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 lg:gap-4">
              {recentProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-white rounded-lg sm:rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group"
                >
                  <a href={`/product/${product.id}`} className="block">
                    <div className="relative">
                      <div className="absolute top-2 left-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs sm:text-sm font-bold z-10 whitespace-nowrap">
                        Nouveau
                      </div>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleToggleFavorite(product.id);
                        }}
                        className="absolute top-2 right-2 w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-red-50 transition-colors z-10 cursor-pointer"
                      >
                        <Heart className={`${isInWishlist(product.id) ? 'fill-red-500 text-red-500' : 'text-gray-700'} text-base sm:text-xl`} />
                      </button>
                      <div className="relative w-full h-36 sm:h-48 lg:h-64">
                        <img
                          src={product.image}
                          alt={product.name}
                          loading="lazy"
                          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    </div>
  
                    <div className="p-1.5 sm:p-3 lg:p-4">
                      <span className="text-[8px] sm:text-xs text-gray-500 mb-0.5 block">{(product.category as any)?.name || (product.category as string)}</span>
                      <h3 className="text-[10px] sm:text-sm lg:text-base font-semibold text-gray-800 mb-0.5 sm:mb-2 line-clamp-2 min-h-[1.5rem] sm:min-h-[2.5rem]">
                        {product.name}
                      </h3>
  
                      <div className="flex items-center gap-1 sm:gap-2 mb-1 sm:mb-3">
                        <span className="text-sm sm:text-lg lg:text-2xl font-bold text-[#FE7C04]">
                          {product.price.toLocaleString()} CFA
                        </span>
                      </div>
  
                      {/* Stock - Admin uniquement */}
                      {/* Désactivé: ne pas afficher le stock aux clients */}
                      {/* {user && user.role === 'admin' && ( */}
                      {/* <div className="flex items-center gap-1 mb-2 sm:mb-3"> */}
                      {/*   <div className="flex-1 bg-gray-200 rounded-full h-1.5 sm:h-2"> */}
                      {/*     <div */}
                      {/*       className="bg-[#FE7C04] h-1.5 sm:h-2 rounded-full transition-all duration-300" */}
                      {/*       style={{ width: `${Math.min((product.stock / 100) * 100, 100)}%` }} */}
                      {/*     ></div> */}
                      {/*   </div> */}
                      {/*   <span className="text-[10px] sm:text-xs text-gray-600 whitespace-nowrap"> */}
                      {/*     {product.stock} restants */}
                      {/*   </span> */}
                      {/* </div> */}
                      {/* )} */}
                    </div>
                  </a>
  
                  <div className="px-1.5 sm:px-3 lg:px-4 pb-1.5 sm:pb-3 lg:pb-4">
                    {stockErrors[product.id] && (
                      <div className="mb-1 p-1.5 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-red-600 text-[10px]">{stockErrors[product.id]}</p>
                      </div>
                    )}
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        handleAddToCart(product);
                      }}
                      disabled={product.stock <= 0}
                      className="w-full bg-[#FE7C04] text-white py-1 sm:py-2 lg:py-3 rounded-lg hover:bg-[#E56F03] disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium cursor-pointer whitespace-nowrap text-[10px] sm:text-sm lg:text-base flex items-center justify-center gap-1 sm:gap-2"
                    >
                      <ShoppingCart className="text-xs sm:text-base lg:text-lg" />
                      <span className="hidden sm:inline">{product.stock <= 0 ? 'Rupture de stock' : 'Ajouter'}</span>
                      <span className="sm:hidden">{product.stock <= 0 ? '✗' : '+'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </section>
    );
  }

  return (
    <div>
      {/* Section Offres du jour - Masquer si aucune offre */}
      <section className={`mb-8 sm:mb-12 ${deals.length === 0 ? 'hidden' : ''}`}>
        {/* Header avec timer */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 sm:mb-6 gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1 sm:mb-2">
              Offres du jour
            </h2>
            <p className="text-xs sm:text-sm text-gray-600">Ne manquez pas ces promotions exceptionnelles !</p>
          </div>

          <div className="flex items-center gap-2 bg-orange-500 text-white px-3 sm:px-4 py-2 sm:py-3 rounded-lg shadow-lg">
            <Clock className="text-lg sm:text-xl" />
            <span className="font-bold text-sm sm:text-base">Offres limitées</span>
          </div>
        </div>

        {deals.length === 0 ? (
          <div className="text-center py-16 bg-orange-50 rounded-xl border-2 border-dashed border-orange-200">
            <div className="max-w-md mx-auto">
              <Tag className="text-6xl sm:text-7xl text-orange-300 mb-6 mx-auto" />
              <h3 className="text-lg sm:text-xl font-semibold text-gray-800 mb-3">
                Aucune offre disponible pour le moment
              </h3>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Nos offres spéciales arrivent bientôt ! Restez connecté pour ne pas manquer les meilleures promotions.
              </p>
              <div className="mt-6 flex items-center justify-center gap-2 text-orange-600">
                <Clock className="text-xl" />
                <span className="font-medium">Revenez bientôt</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 lg:gap-4" data-product-shop>
            {deals.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-lg sm:rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group"
              >
                <a href={`/product/${product.id}`} className="block">
                  {/* Image */}
                  <div className="relative">
                    <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded-full text-xs sm:text-sm font-bold z-10 whitespace-nowrap">
                      -{parseFloat(product.discount?.toString() || '0')}%
                    </div>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleToggleFavorite(product.id);
                      }}
                      className="absolute top-2 right-2 w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-red-50 transition-colors z-10 cursor-pointer"
                    >
                      <Heart className={`${isInWishlist(product.id) ? 'fill-red-500 text-red-500' : 'text-gray-700'} text-base sm:text-xl`} />
                    </button>
                    <div className="relative w-full h-36 sm:h-48 lg:h-64">
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  </div>

                  {/* Contenu */}
                  <div className="p-1.5 sm:p-3 lg:p-4">
                    <span className="text-[8px] sm:text-xs text-gray-500 mb-0.5 block">{(product.category as any)?.name || (product.category as string)}</span>
                    <h3 className="text-[10px] sm:text-sm lg:text-base font-semibold text-gray-800 mb-0.5 sm:mb-2 line-clamp-2 min-h-[1.5rem] sm:min-h-[2.5rem]">
                      {product.name}
                    </h3>

                    {/* Prix */}
                    <div className="flex items-center gap-1 sm:gap-2 mb-2 sm:mb-3">
                      <span className="text-base sm:text-lg lg:text-2xl font-bold text-[#FE7C04]">
                        {product.price.toLocaleString()} CFA
                      </span>
                      <span className="text-[10px] sm:text-xs text-gray-400 line-through">
                        {product.original_price?.toLocaleString()} CFA
                      </span>
                    </div>

                    {/* Stock - Admin uniquement */}
                    {/* Désactivé: ne pas afficher le stock aux clients */}
                    {/* {user && user.role === 'admin' && ( */}
                    {/* <div className="flex items-center gap-1 mb-2 sm:mb-3"> */}
                    {/*   <div className="flex-1 bg-gray-200 rounded-full h-1.5 sm:h-2"> */}
                    {/*     <div */}
                    {/*       className="bg-[#FE7C04] h-1.5 sm:h-2 rounded-full transition-all duration-300" */}
                    {/*       style={{ width: `${Math.min((product.stock / 100) * 100, 100)}%` }} */}
                    {/*     ></div> */}
                    {/*   </div> */}
                    {/*   <span className="text-[10px] sm:text-xs text-gray-600 whitespace-nowrap"> */}
                    {/*     {product.stock} restants */}
                    {/*   </span> */}
                    {/* </div> */}
                    {/* )} */}
                  </div>
                </a>

                {/* Bouton Ajouter au panier */}
                <div className="px-1.5 sm:px-3 lg:px-4 pb-1.5 sm:pb-3 lg:pb-4">
                  {stockErrors[product.id] && (
                    <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-red-600 text-xs">{stockErrors[product.id]}</p>
                    </div>
                  )}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      handleAddToCart(product);
                    }}
                    disabled={product.stock <= 0}
                    className="w-full bg-[#FE7C04] text-white py-1.5 sm:py-2 lg:py-3 rounded-lg hover:bg-[#E56F03] disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium cursor-pointer whitespace-nowrap text-xs sm:text-sm lg:text-base flex items-center justify-center gap-1 sm:gap-2"
                  >
                    <ShoppingCart className="text-sm sm:text-base lg:text-lg" />
                    <span className="hidden sm:inline">{product.stock <= 0 ? 'Rupture de stock' : 'Ajouter'}</span>
                    <span className="sm:hidden">{product.stock <= 0 ? '✗' : '+'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section Produits Récents */}
      <section className="mb-8 sm:mb-12">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 sm:mb-6 gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1 sm:mb-2">
              Nos Produits Récents
            </h2>
            <p className="text-xs sm:text-sm text-gray-600">Découvrez nos dernières nouveautés</p>
          </div>

          <div className="flex items-center gap-2 bg-green-600 text-white px-3 sm:px-4 py-2 sm:py-3 rounded-lg shadow-lg">
            <i className="ri-time-line text-lg sm:text-xl" />
            <span className="font-bold text-sm sm:text-base">Nouveautés</span>
          </div>
        </div>

        {recentProducts.length === 0 ? (
          <div className="text-center py-16 bg-green-50 rounded-xl border-2 border-dashed border-green-200">
            <div className="max-w-md mx-auto">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <i className="ri-shopping-bag-3-line text-3xl text-green-600"></i>
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-gray-800 mb-3">
                Produits en préparation
              </h3>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Nos nouveaux produits arrivent bientôt ! Restez à l'affût des dernières tendances.
              </p>
              <div className="mt-6 flex items-center justify-center gap-2 text-green-600">
                <i className="ri-refresh-line text-xl"></i>
                <span className="font-medium">Bientôt disponible</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 lg:gap-4">
            {recentProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-lg sm:rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group"
              >
                <a href={`/product/${product.id}`} className="block">
                  <div className="relative">
                    <div className="absolute top-2 left-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs sm:text-sm font-bold z-10 whitespace-nowrap">
                      Nouveau
                    </div>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleToggleFavorite(product.id);
                      }}
                      className="absolute top-2 right-2 w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-red-50 transition-colors z-10 cursor-pointer"
                    >
                      <Heart className={`${isInWishlist(product.id) ? 'fill-red-500 text-red-500' : 'text-gray-700'} text-base sm:text-xl`} />
                    </button>
                    <div className="relative w-full h-36 sm:h-48 lg:h-64">
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  </div>

                  <div className="p-1.5 sm:p-3 lg:p-4">
                    <span className="text-[8px] sm:text-xs text-gray-500 mb-0.5 block">{(product.category as any)?.name || (product.category as string)}</span>
                    <h3 className="text-[10px] sm:text-sm lg:text-base font-semibold text-gray-800 mb-0.5 sm:mb-2 line-clamp-2 min-h-[1.5rem] sm:min-h-[2.5rem]">
                      {product.name}
                    </h3>

                    <div className="flex items-center gap-1 sm:gap-2 mb-1 sm:mb-3">
                      <span className="text-sm sm:text-lg lg:text-2xl font-bold text-[#FE7C04]">
                        {product.price.toLocaleString()} CFA
                      </span>
                    </div>

                    {/* Stock - Admin uniquement */}
                    {/* Désactivé: ne pas afficher le stock aux clients */}
                    {/* {user && user.role === 'admin' && ( */}
                    {/* <div className="flex items-center gap-1 mb-2 sm:mb-3"> */}
                    {/*   <div className="flex-1 bg-gray-200 rounded-full h-1.5 sm:h-2"> */}
                    {/*     <div */}
                    {/*       className="bg-[#FE7C04] h-1.5 sm:h-2 rounded-full transition-all duration-300" */}
                    {/*       style={{ width: `${Math.min((product.stock / 100) * 100, 100)}%` }} */}
                    {/*     ></div> */}
                    {/*   </div> */}
                    {/*   <span className="text-[10px] sm:text-xs text-gray-600 whitespace-nowrap"> */}
                    {/*     {product.stock} restants */}
                    {/*   </span> */}
                    {/* </div> */}
                    {/* )} */}
                  </div>
                </a>

                <div className="px-1.5 sm:px-3 lg:px-4 pb-1.5 sm:pb-3 lg:pb-4">
                  {stockErrors[product.id] && (
                    <div className="mb-1 p-1.5 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-red-600 text-xs">{stockErrors[product.id]}</p>
                    </div>
                  )}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      handleAddToCart(product);
                    }}
                    disabled={product.stock <= 0}
                    className="w-full bg-[#FE7C04] text-white py-1.5 sm:py-2 lg:py-3 rounded-lg hover:bg-[#E56F03] disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium cursor-pointer whitespace-nowrap text-xs sm:text-sm lg:text-base flex items-center justify-center gap-1 sm:gap-2"
                  >
                    <ShoppingCart className="text-sm sm:text-base lg:text-lg" />
                    <span className="hidden sm:inline">{product.stock <= 0 ? 'Rupture de stock' : 'Ajouter'}</span>
                    <span className="sm:hidden">{product.stock <= 0 ? '✗' : '+'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
