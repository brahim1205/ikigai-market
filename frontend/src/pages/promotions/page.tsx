import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import CommonNavbar from '../../components/CommonNavbar';
import Footer from '../home/components/Footer';
import SEOHead from '../../components/SEOHead';
import { AdminPagination } from '../../components/admin';
import { formatPricePerUnit } from '../../lib/intl';
import { API_CONFIG } from '../../lib/apiConfig';
import { useCartStore } from '../../store/useCartStore';
import { useWishlistStore } from '../../store/useWishlistStore';
import { useAuthStore } from '../../store/useAuthStore';
import { mockProducts, mockCategories, type Product } from '../../lib/data';
import { Heart, ShoppingCart, Filter, SlidersHorizontal } from 'lucide-react';

const API_BASE = API_CONFIG.BASE_URL;

const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Erreur réseau' }));
    throw new Error(error.message || `Erreur ${response.status}`);
  }
  return response.json();
};

export default function Promotions() {
  const { getTotalItems } = useCartStore();
  const { toggleItem, isInWishlist } = useWishlistStore();
  const { user } = useAuthStore();
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('search') || '';

  const [products, setProducts] = useState<Product[]>([]);
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stockErrors, setStockErrors] = useState<Record<number, string>>({});

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 20000]);
  const [sortBy, setSortBy] = useState<string>('discount');
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 20;

  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://ikigaimarketsn.com';

  const promotionsSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Promotions et offres spéciales - IKIGAÏ Market',
    description: 'Découvrez nos meilleures promotions et offres spéciales sur une large sélection de produits frais et bio.',
    url: `${siteUrl}/promotions`,
    isPartOf: { '@type': 'WebSite', name: 'IKIGAÏ Market', url: siteUrl }
  };

  useEffect(() => {
    loadPromotions();
    loadCategories();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      setIsSearching(true);
      apiRequest(`/products/public?search=${encodeURIComponent(searchQuery)}`)
        .then(res => setSearchResults(res.data || []))
        .catch(() => setSearchResults([]))
        .finally(() => setIsSearching(false));
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

  const loadPromotions = async () => {
    try {
      const response = await apiRequest('/products/public');
      const promotionsData = (response.data || []).filter((p: Product) => p.is_active && p.discount && parseFloat(p.discount.toString()) > 0);
      setProducts(promotionsData);
    } catch {
      const promotionsData = mockProducts.filter(p => p.is_active && p.discount && p.discount > 0);
      setProducts(promotionsData);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await apiRequest('/categories/public');
    } catch {
      // silently fail
    }
  };

  const filteredProducts = products.filter(p => {
    if (selectedCategory !== 'all' && p.category_id !== parseInt(selectedCategory)) return false;
    if (p.price < priceRange[0] || p.price > priceRange[1]) return false;
    return true;
  }).sort((a, b) => {
    switch (sortBy) {
      case 'discount': return parseFloat((b.discount as any)?.toString() || '0') - parseFloat((a.discount as any)?.toString() || '0');
      case 'price-low': return a.price - b.price;
      case 'price-high': return b.price - a.price;
      case 'name': return a.name.localeCompare(b.name);
      default: return 0;
    }
  });

  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
  const paginatedProducts = filteredProducts.slice((currentPage - 1) * productsPerPage, currentPage * productsPerPage);

  const handleToggleFavorite = async (product: Product) => {
    await toggleItem({
      product_id: product.id,
      product_name: product.name,
      product_price: product.price,
      product_image: product.image,
      product_category: (product.category as any)?.name || (product.category as string) || '',
      product_unit: product.unit,
    });
  };

  const handleAddToCart = async (product: Product) => {
    if (product.stock <= 0) {
      setStockErrors(prev => ({ ...prev, [product.id]: 'Ce produit est en rupture de stock' }));
      return;
    }
    try {
      await useCartStore.getState().addItem({ product_id: product.id, product_name: product.name, product_price: product.price, product_image: product.image, product_category: (product.category as any)?.name || '', product_unit: product.unit });
    } catch {
      setStockErrors(prev => ({ ...prev, [product.id]: 'Erreur lors de l\'ajout au panier' }));
    }
  };

  const renderProductCard = (product: Product) => (
    <div key={product.id} className="bg-white rounded-lg sm:rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group">
      <Link to={`/product/${product.id}`} className="block">
        <div className="relative">
          {product.discount && <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded-full text-xs font-bold z-10">-{parseFloat(product.discount.toString())}%</div>}
          <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleToggleFavorite(product); }} className="absolute top-2 right-2 w-8 h-8 bg-white rounded-full shadow flex items-center justify-center hover:bg-red-50 z-10 cursor-pointer">
            <Heart className={isInWishlist(product.id) ? 'fill-red-500 text-red-500' : 'text-gray-700'} />
          </button>
          <div className="w-full h-36 sm:h-48 lg:h-64"><img src={product.image} alt={product.name} loading="lazy" className="w-full h-full object-cover" /></div>
        </div>
        <div className="p-2 sm:p-3 lg:p-4">
          <span className="text-xs text-gray-500">{(product.category as any)?.name || product.category}</span>
          <h3 className="text-sm font-semibold text-gray-800 line-clamp-2">{product.name}</h3>
          <div className="flex flex-col">
            <span className="text-lg lg:text-2xl font-bold text-[#FE7C04]">{formatPricePerUnit(product.price, product.unit)}</span>
            {product.original_price && <span className="text-xs text-gray-400 line-through">{formatPricePerUnit(product.original_price, product.unit)}</span>}
          </div>
        </div>
      </Link>
      <div className="px-2 sm:px-3 lg:px-4 pb-2 sm:pb-3 lg:pb-4">
        <button onClick={(e) => { e.preventDefault(); handleAddToCart(product); }} disabled={product.stock <= 0} className="w-full bg-[#FE7C04] text-white py-2 rounded-lg hover:bg-[#E56F03] disabled:bg-gray-400 font-medium text-sm flex items-center justify-center gap-2">
          <ShoppingCart className="w-4 h-4" />
          {product.stock <= 0 ? 'Rupture' : 'Ajouter'}
        </button>
      </div>
    </div>
  );

  if (loading) {
    return (
      <>
        <SEOHead title="Promotions - IKIGAÏ Market" />
        <div className="min-h-screen bg-gray-50"><CommonNavbar cartItemsCount={getTotalItems()} /><div className="pt-32 max-w-7xl mx-auto px-4 py-6"><div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">{Array.from({ length: 8 }).map((_, i) => (<div key={i} className="bg-white rounded-lg h-64 animate-pulse" />))}</div></div></div>
      </>
    );
  }

  return (
    <>
      <SEOHead title={searchQuery ? `Résultats pour "${searchQuery}" - IKIGAÏ Market` : 'Promotions - IKIGAÏ Market'} />
      <div className="min-h-screen bg-gray-50">
        <CommonNavbar cartItemsCount={getTotalItems()} />
        <main className="pt-32 pb-44 sm:pt-36 sm:pb-44 lg:pt-28 lg:pb-12">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6">
            <div className="mb-8 sm:mb-12 mt-4">
              {searchQuery ? (
                <><h1 className="text-xl sm:text-3xl lg:text-4xl font-bold text-gray-800 mb-3">🔍 Résultats de recherche</h1><p className="text-gray-600">{isSearching ? 'Recherche en cours...' : `${searchResults.length} résultat(s) pour "${searchQuery}"`}</p></>
              ) : (
                <><h1 className="text-xl sm:text-3xl lg:text-4xl font-bold text-gray-800 mb-3">🏷️ Promotions et offres spéciales</h1><p className="text-gray-600">Découvrez nos meilleures promotions</p></>
              )}
            </div>

            {searchQuery ? (
              <div>
                {isSearching ? (
                  <div className="text-center py-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FE7C04] mx-auto"></div><p className="mt-4 text-gray-600">Recherche en cours...</p></div>
                ) : searchResults.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-xl">
                    <i className="ri-search-line text-6xl text-gray-300 mb-4"></i>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">Aucun résultat trouvé</h3>
                    <p className="text-gray-600 mb-4">Aucun produit ne correspond à "{searchQuery}"</p>
                    <Link to="/promotions" className="inline-block px-6 py-2 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56F03]">Voir toutes les promotions</Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">{searchResults.map(renderProductCard)}</div>
                )}
              </div>
            ) : (
              <>
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6 mb-6">
                  <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
                    <div className="flex items-center gap-4">
                      <button onClick={() => setShowFilters(!showFilters)} className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg"><SlidersHorizontal size={18} /><span className="hidden sm:inline">Filtres</span></button>
                      <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg">
                        <option value="discount">Réduction</option>
                        <option value="price-low">Prix croissant</option>
                        <option value="price-high">Prix décroissant</option>
                        <option value="name">Nom</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-600">{filteredProducts.length} produit(s)</span>
                      <div className="flex items-center gap-2 bg-red-100 px-4 py-2 rounded-lg"><i className="ri-time-line text-red-600"></i><span className="text-red-600 font-semibold text-sm">Offres limitées</span></div>
                    </div>
                  </div>
                  {showFilters && (
                    <div className="mt-6 pt-6 border-t border-gray-200 grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div><label className="block text-sm font-medium text-gray-700 mb-2">Catégorie</label><select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg"><option value="all">Toutes</option></select></div>
                      <div><label className="block text-sm font-medium text-gray-700 mb-2">Prix: {priceRange[0]} - {priceRange[1]} CFA</label><input type="range" min="0" max="20000" step="500" value={priceRange[1]} onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])} className="w-full" /></div>
                      <div className="flex items-end"><button onClick={() => { setSelectedCategory('all'); setPriceRange([0, 20000]); setSortBy('discount'); }} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg">Réinitialiser</button></div>
                    </div>
                  )}
                </div>

                {filteredProducts.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-xl"><i className="ri-price-tag-3-line text-6xl text-gray-300 mb-4"></i><h3 className="text-xl font-bold text-gray-800 mb-2">Aucune promotion disponible</h3><p className="text-gray-600">Revenez bientôt</p></div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">{paginatedProducts.map(renderProductCard)}</div>
                    {totalPages > 1 && <AdminPagination currentPage={currentPage} totalPages={totalPages} totalItems={filteredProducts.length} itemsPerPage={productsPerPage} onPageChange={setCurrentPage} />}
                  </>
                )}
              </>
            )}
          </div>
        </main>
        <Footer />
      </div>
    </>
  );
}
