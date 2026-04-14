import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Menu,
  Search,
  Heart,
  ShoppingCart,
  User,
  Phone,
  X,
  Home,
  Tag,
  MapPin,
  Facebook,
  Instagram,
  Twitter,
  ShoppingBag
} from 'lucide-react';
import SearchModal from './SearchModal';
import LanguageSwitcher from './LanguageSwitcher';

interface CommonNavbarProps {
  cartItemsCount?: number;
}

export default function CommonNavbar({ cartItemsCount = 0 }: CommonNavbarProps) {
  const { t } = useTranslation();
  const [wishlistCount, setWishlistCount] = useState(0);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const updateWishlistCount = () => {
      const savedWishlist = localStorage.getItem('wishlist');
      if (savedWishlist) {
        const wishlist = JSON.parse(savedWishlist);
        setWishlistCount(wishlist.length);
      }
    };

    updateWishlistCount();
    window.addEventListener('storage', updateWishlistCount);
    window.addEventListener('wishlist-updated', updateWishlistCount);
    
    return () => {
      window.removeEventListener('storage', updateWishlistCount);
      window.removeEventListener('wishlist-updated', updateWishlistCount);
    };
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (searchQuery.trim().length < 2) {
        setSuggestions([]);
        return;
      }

      try {
        const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:3000/api/v1';
        const response = await fetch(`${API_BASE}/products/public?search=${encodeURIComponent(searchQuery.trim())}&limit=5`);
        const data = await response.json();
        setSuggestions(data.data || []);
        setShowSuggestions(true);
      } catch (error) {
        console.error('Error fetching suggestions:', error);
      }
    };

    const debounce = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(debounce);
  }, [searchQuery]);

  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/promotions?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (productId: number) => {
    setShowSuggestions(false);
    setSearchQuery('');
    window.location.href = `/product/${productId}`;
  };

  const handleSearchBlur = () => {
    setTimeout(() => setShowSuggestions(false), 200);
  };

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 bg-white shadow-md z-40">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex items-center justify-between h-20 sm:h-24 lg:h-28">
            {/* Menu burger - Visible sur mobile et tablette */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
              aria-label={t('navigation.openMenu')}
            >
              <Menu size={24} className="text-gray-700" />
            </button>

            {/* Logo */}
            <a href="/" className="flex items-center cursor-pointer">
              <img 
                src="https://static.readdy.ai/image/0df2c23a4109099c63bbdba8a25becb7/0b5aaf28075d7366cb3954e6583de55d.png" 
                alt="IKIGAÏ Market" 
                className="h-20 sm:h-24 lg:h-28 w-auto"
              />
            </a>

            {/* Barre de recherche centrée */}
            <div className="hidden lg:flex flex-1 justify-center px-4 relative">
              <form onSubmit={handleSearch} className="relative w-full max-w-2xl">
                <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 z-10" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={handleSearchBlur}
                  placeholder={t('search.searchPlaceholder')}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6B35] focus:border-transparent"
                />
                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto">
                    {suggestions.map((product) => (
                      <div
                        key={product.id}
                        className="flex items-center gap-3 p-2 hover:bg-gray-50 cursor-pointer"
                        onClick={() => handleSuggestionClick(product.id)}
                      >
                        {product.image && (
                          <img src={product.image} alt={product.name} className="w-10 h-10 object-cover rounded" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800 truncate">{product.name}</p>
                          <p className="text-xs text-gray-500">{product.category?.name || product.category}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </form>
            </div>

            {/* Navigation desktop avec icônes */}
            <div className="hidden lg:flex items-center gap-2">
              <a
                href="/"
                className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                title={t('navigation.home')}
              >
                <Home size={20} className="text-gray-700" />
              </a>
              <a
                href="/catalog"
                className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                title="Catalogue"
              >
                <ShoppingBag size={20} className="text-gray-700" />
              </a>
              <a
                href="/promotions"
                className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                title={t('navigation.promotions')}
              >
                <Tag size={20} className="text-gray-700" />
              </a>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Favoris */}
              <a
                href="/wishlist"
                className="relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                aria-label={t('navigation.favorites')}
              >
                <Heart size={20} className="sm:w-6 sm:h-6 text-gray-700" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#FF6B35] text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {wishlistCount > 9 ? '9+' : wishlistCount}
                  </span>
                )}
              </a>

              {/* Panier */}
              <a
                href="/cart"
                className="relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                aria-label={t('navigation.cart')}
              >
                <ShoppingCart size={20} className="sm:w-6 sm:h-6 text-gray-700" />
                {cartItemsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#FF6B35] text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {cartItemsCount > 9 ? '9+' : cartItemsCount}
                  </span>
                )}
              </a>

              {/* Compte */}
              <Link
                to="/account"
                className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                aria-label={t('navigation.account')}
              >
                <User size={20} className="sm:w-6 sm:h-6 text-gray-700" />
              </Link>

              {/* Contact */}
              <a
                href="/contact"
                className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                aria-label={t('navigation.contact')}
              >
                <Phone size={20} className="sm:w-6 sm:h-6 text-gray-700" />
              </a>

              {/* Sélecteur de langue */}
              <LanguageSwitcher />
            </div>
          </div>
        </div>

        {/* Barre de recherche mobile */}
        <div className="sm:hidden border-t border-gray-200 px-3 py-2 relative">
          <form onSubmit={handleSearch} className="relative">
            <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 z-10" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setShowSuggestions(true)}
              onBlur={handleSearchBlur}
              placeholder={t('search.searchPlaceholder')}
              className="w-full pl-10 pr-4 py-2 bg-gray-100 rounded-lg text-gray-500 text-sm border-none focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
            />
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                {suggestions.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center gap-2 p-2 hover:bg-gray-50 cursor-pointer"
                    onClick={() => handleSuggestionClick(product.id)}
                  >
                    {product.image && (
                      <img src={product.image} alt={product.name} className="w-8 h-8 object-cover rounded" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{product.name}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      </nav>

      {/* Menu mobile */}
      {isMobileMenuOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/50 z-50 lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          ></div>
          <div className="fixed top-0 left-0 h-full w-72 sm:w-80 bg-white shadow-2xl z-50 transform transition-transform duration-300 lg:hidden">
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200">
                <img 
                  src="https://static.readdy.ai/image/0df2c23a4109099c63bbdba8a25becb7/0b5aaf28075d7366cb3954e6583de55d.png" 
                  alt="IKIGAÏ Market" 
                  className="h-10 sm:h-12 w-auto"
                />
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                  aria-label={t('navigation.closeMenu')}
                >
                  <X size={24} className="text-gray-700" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto py-6 px-4">
                <div className="space-y-1">
                  <a
                    href="/"
                    className="flex items-center gap-3 px-3 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <Home size={20} className="w-5 h-5" />
                    <span className="font-medium">{t('navigation.home')}</span>
                  </a>
                  <a
                    href="/promotions"
                    className="flex items-center gap-3 px-3 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <Tag size={20} className="w-5 h-5" />
                    <span className="font-medium">{t('navigation.promotions')}</span>
                  </a>
                  <a
                    href="/catalog"
                    className="flex items-center gap-3 px-3 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <ShoppingBag size={20} className="w-5 h-5" />
                    <span className="font-medium">Catalogue</span>
                  </a>
                  <a
                    href="/wishlist"
                    className="flex items-center gap-3 px-3 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <Heart size={20} className="w-5 h-5" />
                    <span className="font-medium">{t('navigation.favorites')}</span>
                  </a>
                  <a
                    href="/cart"
                    className="flex items-center gap-3 px-3 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <ShoppingCart size={20} className="w-5 h-5" />
                    <span className="font-medium">{t('navigation.cart')}</span>
                  </a>
                  <a
                    href="/contact"
                    className="flex items-center gap-3 px-3 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <Phone size={20} className="w-5 h-5" />
                    <span className="font-medium">{t('navigation.contact')}</span>
                  </a>
                </div>
              </nav>
              <div className="p-4 sm:p-6 border-t border-gray-200">
                <div className="flex items-center gap-3 text-sm text-gray-600 mb-3">
                  <MapPin size={20} className="text-[#FF6B35]" />
                  <div>
                    <p className="font-medium text-gray-800">Guediawaye</p>
                    <p className="text-xs">Cité Serigne Saliou</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a href="#" className="w-9 h-9 bg-gray-100 hover:bg-orange-100 rounded-lg flex items-center justify-center transition-colors cursor-pointer">
                    <Facebook size={18} className="text-gray-700" />
                  </a>
                  <a href="#" className="w-9 h-9 bg-gray-100 hover:bg-orange-100 rounded-lg flex items-center justify-center transition-colors cursor-pointer">
                    <Instagram size={18} className="text-gray-700" />
                  </a>
                  <a href="#" className="w-9 h-9 bg-gray-100 hover:bg-orange-100 rounded-lg flex items-center justify-center transition-colors cursor-pointer">
                    <Twitter size={18} className="text-gray-700" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Modal de recherche */}
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}
