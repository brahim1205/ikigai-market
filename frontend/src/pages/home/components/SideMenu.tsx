import { X, Home, Tag, Heart, ShoppingCart, Headphones, Facebook, Instagram, Twitter } from 'lucide-react';

interface SideMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SideMenu({ isOpen, onClose }: SideMenuProps) {

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-50 lg:hidden"
          onClick={onClose}
        ></div>
      )}

      {/* Menu */}
      <div
        className={`fixed top-0 left-0 h-full w-72 sm:w-80 bg-white shadow-2xl z-50 transform transition-transform duration-300 lg:hidden ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200">
            <img 
              src="https://static.readdy.ai/image/0df2c23a4109099c63bbdba8a25becb7/0b5aaf28075d7366cb3954e6583de55d.png" 
              alt="IKIGAÏ Market" 
              className="h-10 sm:h-12 w-auto"
            />
            <button
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
            >
              <X className="text-2xl text-gray-700" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto py-6 px-4">
            <div className="space-y-6">
              {/* Navigation principale */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 px-2">
                  Navigation
                </h3>
                <div className="space-y-1">
                  <a
                    href="/"
                    className="flex items-center gap-3 px-3 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <Home className="text-xl w-5 h-5 flex items-center justify-center" />
                    <span className="font-medium">Accueil</span>
                  </a>
                  <a
                    href="/promotions"
                    className="flex items-center gap-3 px-3 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <Tag className="text-xl w-5 h-5 flex items-center justify-center" />
                    <span className="font-medium">Promotions</span>
                  </a>
                  <a
                    href="/wishlist"
                    className="flex items-center gap-3 px-3 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <Heart className="text-xl w-5 h-5 flex items-center justify-center" />
                    <span className="font-medium">Favoris</span>
                  </a>
                  <a
                    href="/cart"
                    className="flex items-center gap-3 px-3 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <ShoppingCart className="text-xl w-5 h-5 flex items-center justify-center" />
                    <span className="font-medium">Panier</span>
                  </a>
                  <a
                    href="/contact"
                    className="flex items-center gap-3 px-3 py-2.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <Headphones className="text-xl w-5 h-5 flex items-center justify-center" />
                    <span className="font-medium">Contact</span>
                  </a>
                </div>
              </div>
            </div>
          </nav>

          {/* Footer */}
          <div className="p-4 sm:p-6 border-t border-gray-200">
            <div className="flex items-center gap-3 text-sm text-gray-600 mb-3">
              <Headphones className="text-xl text-[#FE7C04]" />
              <div>
                <p className="font-medium text-gray-800">Service client</p>
                <p className="text-xs">Lun-Sam: 8h-20h</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a href="#" className="w-9 h-9 bg-gray-100 hover:bg-[#FEF1E1] rounded-lg flex items-center justify-center transition-colors cursor-pointer">
                <Facebook className="text-lg text-gray-700" />
              </a>
              <a href="#" className="w-9 h-9 bg-gray-100 hover:bg-[#FEF1E1] rounded-lg flex items-center justify-center transition-colors cursor-pointer">
                <Instagram className="text-lg text-gray-700" />
              </a>
              <a href="#" className="w-9 h-9 bg-gray-100 hover:bg-[#FEF1E1] rounded-lg flex items-center justify-center transition-colors cursor-pointer">
                <Twitter className="text-lg text-gray-700" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
