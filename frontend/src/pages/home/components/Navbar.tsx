
import { useState } from 'react';
import { Link } from 'react-router-dom';
import SearchModal from '../../../components/SearchModal';
import { Menu, Search, Heart, ShoppingCart, User } from 'lucide-react';
import { useAuthStore } from '../../../store/useAuthStore';

interface NavbarProps {
  onMenuClick: () => void;
  cartItemsCount: number;
}

export default function Navbar({ onMenuClick, cartItemsCount }: NavbarProps) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 bg-white shadow-md z-40">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            {/* Menu burger - Visible sur mobile et tablette */}
            <button
              onClick={onMenuClick}
              className="lg:hidden w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
              aria-label="Ouvrir le menu"
            >
              <Menu className="text-2xl text-gray-700" />
            </button>

            {/* Logo */}
            <a href="/" className="flex items-center cursor-pointer">
              <img 
                src="https://static.readdy.ai/image/0df2c23a4109099c63bbdba8a25becb7/0b5aaf28075d7366cb3954e6583de55d.png" 
                alt="IKIGAÏ Market" 
                className="h-20 sm:h-24 lg:h-28 w-auto"
              />
            </a>

            {/* Navigation Desktop */}
            <div className="hidden lg:flex items-center gap-8">
              <a href="/" className="text-gray-700 hover:text-[#FF6B35] font-medium transition-colors cursor-pointer whitespace-nowrap">
                Accueil
              </a>
              <a href="/promotions" className="text-gray-700 hover:text-[#FF6B35] font-medium transition-colors cursor-pointer whitespace-nowrap">
                Promotions
              </a>
              <a href="/contact" className="text-gray-700 hover:text-[#FF6B35] font-medium transition-colors cursor-pointer whitespace-nowrap">
                Contact
              </a>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Recherche - Desktop uniquement */}
              <button
                onClick={() => setIsSearchOpen(true)}
                className="hidden sm:flex w-9 h-9 sm:w-10 sm:h-10 items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Rechercher"
              >
                <Search className="text-xl sm:text-2xl text-gray-700" />
              </button>

              {/* Favoris */}
              <a
                href="/wishlist"
                className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Favoris"
              >
                <Heart className="text-xl sm:text-2xl text-gray-700" />
              </a>

              {/* Panier - Mobile */}
              <a
                href="/cart"
                className="lg:hidden relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Panier"
              >
                <ShoppingCart className="text-xl sm:text-2xl text-gray-700" />
                {cartItemsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#FF6B35] text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {cartItemsCount > 9 ? '9+' : cartItemsCount}
                  </span>
                )}
              </a>

              {/* Compte - utilise Link pour navigation côté client */}
              <Link
                to="/account"
                className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Mon compte"
              >
                <User className="text-xl sm:text-2xl text-gray-700" />
              </Link>
            </div>
          </div>
        </div>

        {/* Barre de recherche mobile */}
        <div className="sm:hidden border-t border-gray-200 px-3 py-2">
          <button
            onClick={() => setIsSearchOpen(true)}
            className="w-full flex items-center gap-2 px-3 py-2 bg-gray-100 rounded-lg text-gray-500 text-sm cursor-pointer"
          >
            <Search className="text-lg" />
            <span>Rechercher des produits...</span>
          </button>
        </div>
      </nav>

      {/* Modal de recherche */}
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}
