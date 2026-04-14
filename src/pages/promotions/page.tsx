import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import CommonNavbar from '../../components/CommonNavbar';
import Footer from '../home/components/Footer';
import SEOHead from '../../components/SEOHead';
import { AdminPagination } from '../../components/admin';
import { formatUnit } from '../../lib/intl';
import { useCartStore } from '../../store/useCartStore';
import { useWishlistStore } from '../../store/useWishlistStore';
import { useAuthStore } from '../../store/useAuthStore';
import { mockProducts, mockCategories, type Product } from '../../lib/data';
import { Heart, ShoppingCart, Filter, SlidersHorizontal } from 'lucide-react';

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

export default function Promotions() {
  const { getTotalItems } = useCartStore();
  const { toggleItem, isInWishlist } = useWishlistStore();
  const { user } = useAuthStore();
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('search') || '';

  const [products, setProducts] = useState<Product[]>([]);
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [stockErrors, setStockErrors] = useState<Record<number, string>>({});

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 20000]);
  const [sortBy, setSortBy] = useState<string>('discount');
  const [showFilters, setShowFilters] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 20;

  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://ikigaimarketsn.com';

  const promotionsSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Promotions et offres spéciales - IKIGAÏ Market',
    description: 'Découvrez nos meilleures promotions et offres spéciales sur une large sélection de produits frais et bio. Économisez sur vos courses en ligne.',
    url: `${siteUrl}/promotions`,
    isPartOf: {
      '@type': 'WebSite',
      name: 'IKIGAÏ Market',
      url: siteUrl
    }
  };

  useEffect(() => {
    loadPromotions();
    loadCategories();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [products, selectedCategory, priceRange, sortBy]);

  useEffect(() => {
    if (searchQuery) {
      performSearch(searchQuery);
    } else {
      setSearchResults([]);
      setIsSearching(false);
    }
  }, [searchQuery]);

  const performSearch = async (query: string) => {
    setIsSearching(true);
    try {
      const response = await apiRequest(`/products/public?search=${encodeURIComponent(query)}`);
      setSearchResults(response.data || []);
    } catch (err) {
      const filtered = mockProducts.filter(p => 
        p.name.toLowerCase().includes(query.toLowerCase())
      );
      setSearchResults(filtered);
    }
  };

  const loadPromotions = async () => {
    try {
      const response = await apiRequest('/products/public');
      // Filter only products with discounts
      const promotionsData = (response.data || []).filter((product: Product) =>
        product.is_active && product.discount && parseFloat(product.discount.toString()) > 0
      );
      setProducts(promotionsData);
    } catch (err) {
      // Error silently ignored;
      // Fallback to mock data with discounts
      const promotionsData = mockProducts.filter(product =>
        product.is_active && product.discount && product.discount > 0
      );
      setProducts(promotionsData);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await apiRequest('/categories/public');
      setCategories(response.data || []);
    } catch (err) {
      // Error silently ignored;
      // Fallback to mock data
      setCategories(mockCategories);
    }
  };

  const applyFilters = () => {
    let filtered = [...products];

    // Filtre par catégorie
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(product => product.category_id === parseInt(selectedCategory));
    }

    // Filtre par prix
    filtered = filtered.filter(product =>
      product.price >= priceRange[0] && product.price <= priceRange[1]
    );

    // Tri
    switch (sortBy) {
      case 'discount':
        filtered.sort((a, b) => (parseFloat((b.discount as any)?.toString() || '0')) - (parseFloat((a.discount as any)?.toString() || '0')));
        break;
      case 'price-low':
        filtered.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        filtered.sort((a, b) => b.price - a.price);
        break;
      case 'name':
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'newest':
        filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
    }

    setFilteredProducts(filtered);
    setCurrentPage(1); // Reset to first page when filters change
  };

  const handleToggleFavorite = async (productId: number) => {
    const product = products.find(p => p.id === productId);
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
      const { addItem } = useCartStore.getState();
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

  // Pagination
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
  const startIndex = (currentPage - 1) * productsPerPage;
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + productsPerPage);

  if (loading) {
    return (
      <>
        <SEOHead
          title="Promotions et offres spéciales - IKIGAÏ Market | Épicerie en ligne"
          description="Découvrez nos meilleures promotions et offres spéciales sur une large sélection de produits frais et bio. Économisez sur vos courses en ligne avec IKIGAÏ Market."
          keywords="promotions, offres spéciales, réductions, produits en promotion, épicerie pas cher, bonnes affaires"
          canonical={`${siteUrl}/promotions`}
          schema={promotionsSchema}
        />

        <div className="min-h-screen bg-gray-50">
          <CommonNavbar cartItemsCount={getTotalItems()} />
          <div className="pt-16 sm:pt-20 lg:pt-24 max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-1/3 mb-8"></div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-lg h-64"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEOHead
        title="Promotions et offres spéciales - IKIGAÏ Market | Épicerie en ligne"
        description="Découvrez nos meilleures promotions et offres spéciales sur une large sélection de produits frais et bio. Économisez sur vos courses en ligne avec IKIGAÏ Market."
        keywords="promotions, offres spéciales, réductions, produits en promotion, épicerie pas cher, bonnes affaires"
        canonical={`${siteUrl}/promotions`}
        schema={promotionsSchema}
      />

      <div className="min-h-screen bg-gray-50">
        <CommonNavbar cartItemsCount={getTotalItems()} />


        <main className="pt-32 pb-44 sm:pt-36 sm:pb-44 lg:pt-28 lg:pb-12">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6">
            {/* Header */}
            <div className="mb-8 sm:mb-12 mt-4">
              {searchQuery ? (
                <>
                  <h1 className="text-xl sm:text-3xl lg:text-4xl font-bold text-gray-800 mb-3 sm:mb-4 mt-2">🔍 Résultats de recherche</h1>
                  <p className="text-gray-600 text-sm sm:text-base">
                    {isSearching ? 'Recherche en cours...' : `${searchResults.length} résultat(s) pour "${searchQuery}"`}
                  </p>
                </>
              ) : (
                <>
                  <h1 className="text-xl sm:text-3xl lg:text-4xl font-bold text-gray-800 mb-3 sm:mb-4 mt-2">🏷️ Promotions et offres spéciales</h1>
                  <p className="text-gray-600 text-sm sm:text-base">
                    Découvrez nos meilleures promotions et économisez sur vos courses
                  </p>
                </>
              )}
            </div>

            {searchQuery ? (
              /* Search Results */
              <div>
                {isSearching ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FE7C04] mx-auto"></div>
                    <p className="mt-4 text-gray-600">Recherche en cours...</p>
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-xl">
                    <i className="ri-search-line text-6xl text-gray-300 mb-4"></i>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">Aucun résultat trouvé</h3>
                    <p className="text-gray-600 mb-4">Aucun produit ne correspond à "${searchQuery}"</p>
                    <a href="/promotions" className="inline-block px-6 py-2 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56F03] transition-colors">
                      Voir toutes les promotions
                    </a>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                    {searchResults.map((product) => (
                      <div
                        key={product.id}
                        className="bg-white rounded-lg sm:rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group"
                      >
                        <a href={`/product/${product.id}`} className="block">
                          <div className="relative">
                            {product.discount && (
                              <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded-full text-xs sm:text-sm font-bold z-10 whitespace-nowrap">
                                -{parseFloat(product.discount.toString())}%
                              </div>
                            )}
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
                          <div className="p-2 sm:p-3 lg:p-4">
                            <span className="text-[10px] sm:text-xs text-gray-500 mb-1 block">{(product.category as any)?.name || (product.category as string)}</span>
                            <h3 className="text-xs sm:text-sm lg:text-base font-semibold text-gray-800 mb-1 sm:mb-2 line-clamp-2 min-h-[2rem] sm:min-h-[2.5rem]">
                              {product.name}
                            </h3>
                            <div className="flex flex-col mb-2 sm:mb-3">
                              <span className="text-base sm:text-lg lg:text-2xl font-bold text-[#FE7C04]">
                                {formatUnit(product.price, product.unit)}
                              </span>
                              {product.original_price && (
                                <span className="text-[10px] sm:text-xs text-gray-400 line-through">
                                  {formatUnit(product.original_price, product.unit)}
                                </span>
                              )}
                            </div>
                          </div>
                        </a>
                        <div className="px-2 sm:px-3 lg:px-4 pb-2 sm:pb-3 lg:pb-4">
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
              </div>
            ) : (

            /* Filters and Controls */
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6 mb-6">
              <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
                {/* Filters Toggle */}
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setShowFilters(!showFilters)}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                  >
                    <SlidersHorizontal size={18} />
                    <span className="hidden sm:inline">Filtres</span>
                  </button>

                  {/* Sort */}
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
                  >
                    <option value="discount">Réduction</option>
                    <option value="price-low">Prix croissant</option>
                    <option value="price-high">Prix décroissant</option>
                    <option value="name">Nom</option>
                    <option value="newest">Plus récent</option>
                  </select>
                </div>

                {/* Results */}
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-600">
                    {filteredProducts.length} produit(s) en promotion
                  </span>

                  <div className="flex items-center gap-2 bg-red-100 px-4 py-2 rounded-lg">
                    <i className="ri-time-line text-red-600 text-lg"></i>
                    <span className="text-red-600 font-semibold whitespace-nowrap text-sm">Offres limitées</span>
                  </div>
                </div>
              </div>

              {/* Expanded Filters */}
              {showFilters && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Category Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Catégorie
                      </label>
                      <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
                      >
                        <option value="all">Toutes les catégories</option>
                        {categories.map(category => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Price Range */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Prix: {priceRange[0].toLocaleString()} - {priceRange[1].toLocaleString()} CFA
                      </label>
                      <div className="px-2">
                        <input
                          type="range"
                          min="0"
                          max="20000"
                          step="500"
                          value={priceRange[1]}
                          onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>
                    </div>

                    {/* Clear Filters */}
                    <div className="flex items-end">
                      <button
                        onClick={() => {
                          setSelectedCategory('all');
                          setPriceRange([0, 20000]);
                          setSortBy('discount');
                        }}
                        className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                      >
                        Réinitialiser
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Products Grid */}
            {paginatedProducts.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-xl">
                <i className="ri-price-tag-3-line text-6xl text-gray-300 mb-4"></i>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Aucune promotion disponible</h3>
                <p className="text-gray-600">Revenez bientôt pour découvrir nos nouvelles offres</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                  {paginatedProducts.map((product) => (
                    <div
                      key={product.id}
                      className="bg-white rounded-lg sm:rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group"
                    >
                      <a href={`/product/${product.id}`} className="block">
                        {/* Image */}
                        <div className="relative">
                          {product.discount && (
                            <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded-full text-xs sm:text-sm font-bold z-10 whitespace-nowrap">
                              -{parseFloat(product.discount.toString())}%
                            </div>
                          )}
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

                        {/* Content */}
                        <div className="p-2 sm:p-3 lg:p-4">
                          <span className="text-[10px] sm:text-xs text-gray-500 mb-1 block">{(product.category as any)?.name || (product.category as string)}</span>
                          <h3 className="text-xs sm:text-sm lg:text-base font-semibold text-gray-800 mb-1 sm:mb-2 line-clamp-2 min-h-[2rem] sm:min-h-[2.5rem]">
                            {product.name}
                          </h3>

                          {/* Prix */}
                          <div className="flex flex-col mb-2 sm:mb-3">
                            <span className="text-base sm:text-lg lg:text-2xl font-bold text-[#FE7C04]">
                              {formatUnit(product.price, product.unit)}
                            </span>
                            {product.original_price && (
                              <span className="text-[10px] sm:text-xs text-gray-400 line-through">
                                {formatUnit(product.original_price, product.unit)}
                              </span>
                            )}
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
                      <div className="px-2 sm:px-3 lg:px-4 pb-2 sm:pb-3 lg:pb-4">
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

                {/* Pagination */}
                {totalPages > 1 && (
                  <AdminPagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={filteredProducts.length}
                    itemsPerPage={productsPerPage}
                    onPageChange={setCurrentPage}
                  />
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
