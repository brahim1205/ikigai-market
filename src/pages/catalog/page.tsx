import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import CommonNavbar from '../../components/CommonNavbar';
import Footer from '../home/components/Footer';
import SEOHead from '../../components/SEOHead';
import { AdminPagination } from '../../components/admin';
import { useCartStore } from '../../store/useCartStore';
import { useWishlistStore } from '../../store/useWishlistStore';
import { useAuthStore } from '../../store/useAuthStore';
import { mockProducts, mockCategories, type Product } from '../../lib/data';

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
import { Heart, ShoppingCart, SlidersHorizontal } from 'lucide-react';

export default function CatalogPage() {
  const { t } = useTranslation();
  const { getTotalItems, addItem } = useCartStore();
  const { toggleItem, isInWishlist } = useWishlistStore();
  const { user } = useAuthStore();
  const [searchParams] = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [stockErrors, setStockErrors] = useState<Record<number, string>>({});
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 20000]);
  const [sortBy, setSortBy] = useState<string>('name');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFilters, setShowFilters] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 20;

  useEffect(() => {
    loadProducts();
    loadCategories();
  }, []);

  // Read category from URL parameters
  useEffect(() => {
    const categoryParam = searchParams.get('category');
    if (categoryParam) {
      setSelectedCategory(categoryParam);
    } else {
      setSelectedCategory('all');
    }
  }, [searchParams]);

  useEffect(() => {
    applyFilters();
  }, [products, categories, selectedCategory, priceRange, sortBy]);

  const loadProducts = async () => {
    try {
      const response = await apiRequest('/products/public');
      setProducts(response.data || []);
    } catch (err) {
      // Error silently ignored;
      // Fallback to mock data
      const activeProducts = mockProducts.filter(product => product.is_active);
      setProducts(activeProducts);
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

    // Filtre par catégorie - supporte soit ID soit slug
    if (selectedCategory !== 'all') {
      const normalizedCategory = selectedCategory.trim().toLowerCase();
      const categoryId = Number.parseInt(normalizedCategory, 10);

      if (!Number.isNaN(categoryId)) {
        filtered = filtered.filter(product => product.category_id === categoryId);
      } else {
        const category = categories.find((item) =>
          item.slug?.toLowerCase() === normalizedCategory ||
          item.name?.toLowerCase() === normalizedCategory
        );
        if (category) {
          filtered = filtered.filter(product => product.category_id === category.id);
        } else {
          filtered = [];
        }
      }
    }

    // Filtre par prix
    filtered = filtered.filter(product =>
      product.price >= priceRange[0] && product.price <= priceRange[1]
    );

    // Tri
    switch (sortBy) {
      case 'name':
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'price-low':
        filtered.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        filtered.sort((a, b) => b.price - a.price);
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
      product_category: (product.category as any)?.name || (product.category as string) || '',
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

  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://example.com';

  const catalogSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Catalogue des produits - IKIGAÏ Market',
    url: `${siteUrl}/catalog`,
    description: 'Découvrez notre catalogue complet de produits frais, bio et locaux. Fruits, légumes, viandes, produits laitiers et plus encore.',
  };

  if (loading) {
    return (
      <>
        <SEOHead
          title="Catalogue - IKIGAÏ Market"
          description="Découvrez notre catalogue complet de produits frais et bio"
          canonical={`${siteUrl}/catalog`}
          schema={catalogSchema}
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
        title="Catalogue des produits - IKIGAÏ Market"
        description="Découvrez notre catalogue complet de produits frais, bio et locaux"
        canonical={`${siteUrl}/catalog`}
        schema={catalogSchema}
      />

      <div className="min-h-screen bg-gray-50">
        <CommonNavbar cartItemsCount={getTotalItems()} />

        <main className="pt-16 sm:pt-20 lg:pt-24">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6">
            {/* Header */}
            <div className="mb-6 sm:mb-8">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-800 mb-2">
                🛍️ Catalogue des produits
              </h1>
              <p className="text-gray-600 text-sm sm:text-base">
                Découvrez notre sélection complète de produits frais et bio
              </p>
            </div>

            {/* Filters and Controls */}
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
                    <option value="name">Nom</option>
                    <option value="price-low">Prix croissant</option>
                    <option value="price-high">Prix décroissant</option>
                    <option value="newest">Plus récent</option>
                  </select>
                </div>

                {/* Results count */}
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-600">
                    {filteredProducts.length} produit(s)
                  </span>
                  {filteredProducts.length > 0 && (
                    <button
                      onClick={() => {
                        if (selectedProducts.length === filteredProducts.length) {
                          setSelectedProducts([]);
                        } else {
                          setSelectedProducts(filteredProducts.map(p => p.id));
                        }
                      }}
                      className="text-sm text-orange-600 hover:text-orange-700 underline"
                    >
                      {selectedProducts.length === filteredProducts.length ? 'Tout désélectionner' : 'Tout sélectionner'}
                    </button>
                  )}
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
                          setSortBy('name');
                        }}
                        className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                      >
                        Réinitialiser
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Category Quick Filters */}
              {categories.length > 0 && (
                <div className="mt-4 -mx-3 px-3 overflow-x-auto">
                  <div className="flex gap-2 pb-2" style={{ minWidth: 'max-content' }}>
                    <button
                      onClick={() => setSelectedCategory('all')}
                      className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-all ${
                        selectedCategory === 'all'
                          ? 'bg-[#FE7C04] text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Tous
                    </button>
                    {categories.map(category => (
                      <button
                        key={category.id}
                        onClick={() => setSelectedCategory(category.id.toString())}
                        className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-all ${
                          selectedCategory === category.id.toString()
                            ? 'bg-[#FE7C04] text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {category.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Products Grid */}
            {paginatedProducts.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-xl">
                <i className="ri-shopping-bag-3-line text-6xl text-gray-300 mb-4"></i>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Aucun produit trouvé</h3>
                <p className="text-gray-600">Essayez de modifier vos filtres</p>
              </div>
            ) : (
              <>
                <div className={`grid gap-4 sm:gap-6 ${
                  viewMode === 'grid'
                    ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                    : 'grid-cols-1'
                }`}>
                  {paginatedProducts.map((product) => (
                    <div
                      key={product.id}
                      className={`bg-white rounded-lg sm:rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group relative ${selectedProducts.includes(product.id) ? 'ring-2 ring-orange-500' : ''}`}
                    >
                      {/* Checkbox */}
                      <div className="absolute top-2 left-2 z-20">
                        <input
                          type="checkbox"
                          checked={selectedProducts.includes(product.id)}
                          onChange={(e) => {
                            e.preventDefault();
                            if (selectedProducts.includes(product.id)) {
                              setSelectedProducts(selectedProducts.filter(id => id !== product.id));
                            } else {
                              setSelectedProducts([...selectedProducts, product.id]);
                            }
                          }}
                          className="w-5 h-5 rounded border-gray-300 text-orange-500 focus:ring-orange-500 cursor-pointer"
                        />
                      </div>
                      <a href={`/product/${product.id}`} className="block">
                        {/* Image */}
                        <div className="relative">
                          {product.discount && (
                            <div className="absolute top-2 left-8 bg-red-500 text-white px-2 py-1 rounded-full text-xs sm:text-sm font-bold z-10 whitespace-nowrap">
                              -{product.discount}%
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
                          <div className={`relative w-full ${viewMode === 'grid' ? 'h-36 sm:h-48 lg:h-64' : 'h-48 sm:h-64'}`}>
                            {product.image ? (
                              <img
                                src={product.image}
                                alt={product.name}
                                loading="lazy"
                                className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                                <i className="ri-shopping-bag-3-line text-3xl text-gray-400"></i>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Content */}
                        <div className="p-2 sm:p-3 lg:p-4">
                          <span className="text-[10px] sm:text-xs text-gray-500 mb-1 block">{(product.category as any)?.name || (product.category as string)}</span>
                          <h3 className={`font-semibold text-gray-800 mb-1 sm:mb-2 line-clamp-2 ${
                            viewMode === 'grid' ? 'text-xs sm:text-sm lg:text-base min-h-[2rem] sm:min-h-[2.5rem]' : 'text-base sm:text-lg'
                          }`}>
                            {product.name}
                          </h3>

                          {/* Prix */}
                          <div className="flex items-center gap-1 sm:gap-2 mb-2 sm:mb-3">
                            <span className={`font-bold text-[#FE7C04] ${
                              viewMode === 'grid' ? 'text-base sm:text-lg lg:text-2xl' : 'text-xl sm:text-2xl'
                            }`}>
                              {product.price.toLocaleString()} CFA
                            </span>
                            {product.original_price && (
                              <span className="text-[10px] sm:text-xs text-gray-400 line-through">
                                {product.original_price.toLocaleString()} CFA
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

                {/* Bulk Add to Cart */}
                {selectedProducts.length > 0 && (
                  <div className="fixed bottom-4 left-4 right-4 z-50 sm:left-auto sm:right-4 sm:w-auto">
                    <div className="bg-white rounded-lg shadow-xl border border-gray-200 p-4 flex items-center justify-between gap-4 sm:flex-col sm:gap-2">
                      <span className="text-sm text-gray-700">
                        {selectedProducts.length} produit(s) sélectionné(s)
                      </span>
                      <button
                        onClick={async () => {
                          for (const productId of selectedProducts) {
                            const product = products.find(p => p.id === productId);
                            if (product && product.stock > 0) {
                              try {
                                await addItem({
                                  product_id: product.id,
                                  product_name: product.name,
                                  product_price: product.price,
                                  product_image: product.image,
                                  product_category: (product.category as any)?.name || (product.category as string) || '',
                                  product_unit: product.unit,
                                });
                              } catch (err) {
                                console.error('Error adding to cart:', err);
                              }
                            }
                          }
                          setSelectedProducts([]);
                        }}
                        className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 font-medium text-sm flex items-center gap-2"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        Ajouter au panier
                      </button>
                    </div>
                  </div>
                )}

                {/* Pagination */}
                {filteredProducts.length > 0 && (
                  <div className={`mt-8 ${selectedProducts.length > 0 ? 'mb-20' : ''}`}>
                    <AdminPagination
                      currentPage={currentPage}
                      totalPages={totalPages}
                      totalItems={filteredProducts.length}
                      itemsPerPage={productsPerPage}
                      onPageChange={(page) => {
                        setCurrentPage(page);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  </div>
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
