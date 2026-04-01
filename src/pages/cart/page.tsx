import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CommonNavbar from 'components/CommonNavbar';
import SideMenu from 'pages/home/components/SideMenu';
import Footer from 'pages/home/components/Footer';
import { useCartStore } from 'store/useCartStore';
import { usePromoStore } from 'store/usePromoStore';
import { useAuthStore } from 'store/useAuthStore';
import { SkeletonCartItem, SkeletonCartSummary } from 'components/ui/Skeleton';
import { useWarningToast } from 'components/ui/Toast';

export default function Cart() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const showWarningToast = useWarningToast();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [cartErrors, setCartErrors] = useState<Record<number, string>>({});
  const [promoCode, setPromoCode] = useState('');
  const { items: cart, isLoading: loading, updateQuantity, removeItem, getTotalItems, getSubtotal } = useCartStore();
  const { appliedPromo, isLoading: promoLoading, error: promoError, applyPromoCode, removePromoCode } = usePromoStore();

  const subtotal = getSubtotal();
  const discount = appliedPromo ? appliedPromo.discount_amount : 0;
  const subtotalAfterDiscount = subtotal - discount;
  const deliveryFee = 0; // Frais de livraison fixes
  const total = subtotalAfterDiscount + deliveryFee;

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;
    await applyPromoCode(promoCode.trim().toUpperCase(), subtotal);
    setPromoCode('');
  };

  const handleRemovePromo = () => {
    removePromoCode();
  };

  const handleCheckout = () => {
    if (!user) {
      showWarningToast('Veuillez vous connecter pour passer commande');
      navigate('/login');
      return;
    }
    navigate('/checkout');
  };

  const handleUpdateQuantity = async (productId: number, quantity: number) => {
    try {
      setCartErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[productId];
        return newErrors;
      });
      await updateQuantity(productId, quantity);
    } catch (error) {
      setCartErrors(prev => ({
        ...prev,
        [productId]: 'Erreur lors de la mise à jour. Veuillez réessayer.'
      }));
      // Error silently ignored;
    }
  };

  const handleRemoveItem = async (productId: number) => {
    try {
      setCartErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[productId];
        return newErrors;
      });
      await removeItem(productId);
    } catch (error) {
      setCartErrors(prev => ({
        ...prev,
        [productId]: 'Erreur lors de la suppression. Veuillez réessayer.'
      }));
      // Error silently ignored;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <CommonNavbar cartItemsCount={0} />
        <SideMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />

<main className="pt-16 sm:pt-20 lg:pt-24 pb-6 sm:pb-10">
          <div className="px-3 sm:px-4 lg:px-8 max-w-7xl mx-auto">
            <div className="text-2xl sm:text-4xl font-bold text-gray-800 mb-4 sm:mb-8">Mon Panier</div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-8">
              <div className="lg:col-span-2">
                <div className="bg-white rounded-xl shadow-md overflow-hidden">
                  <div className="p-4 sm:p-6 border-b border-gray-200">
                    <div className="text-base sm:text-xl font-bold text-gray-800">Articles (0)</div>
                  </div>

                  <div className="divide-y divide-gray-200">
                    {Array.from({ length: 3 }).map((_, index) => (
                      <SkeletonCartItem key={index} />
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-1">
                <SkeletonCartSummary />
              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <CommonNavbar cartItemsCount={getTotalItems()} />
      <SideMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />

      <main className="pt-16 sm:pt-20 lg:pt-24 pb-24 sm:pb-28 lg:pb-12">
        <div className="px-3 sm:px-4 lg:px-8 max-w-7xl mx-auto">
          <h1 className="text-2xl sm:text-4xl font-bold text-gray-800 mb-10 sm:mb-14 mt-8">Mon Panier</h1>

          {cart.length === 0 ? (
            <div className="bg-white rounded-xl shadow-md p-8 sm:p-12 text-center">
              <i className="ri-shopping-cart-line text-5xl sm:text-6xl text-gray-300 mb-3 sm:mb-4"></i>
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-2">Votre panier est vide</h2>
              <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">Découvrez nos produits et commencez vos achats</p>
              <button
                onClick={() => navigate('/')}
                className="px-5 sm:px-6 py-2.5 sm:py-3 bg-[#FF6B35] text-white rounded-lg hover:bg-[#E55A24] transition-colors font-medium cursor-pointer whitespace-nowrap text-sm sm:text-base"
              >
                Continuer mes achats
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-8">
              <div className="lg:col-span-2">
                <div className="bg-white rounded-xl shadow-md overflow-hidden">
                  <div className="p-4 sm:p-6 border-b border-gray-200">
                    <h2 className="text-base sm:text-xl font-bold text-gray-800">
                      Articles ({cart.length})
                    </h2>
                  </div>

                  <div className="divide-y divide-gray-200">
                    {cart.map((item) => (
                      <div key={item.product_id} className="p-3 sm:p-6 flex gap-3 sm:gap-4">
                        <div className="relative w-16 h-16 sm:w-24 sm:h-24 flex-shrink-0">
                          <img
                            src={item.product_image}
                            alt={item.product_name}
                            loading="lazy"
                            className="w-full h-full object-cover object-top rounded-lg"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm sm:text-lg font-semibold text-gray-800 mb-1 line-clamp-2">
                            {item.product_name}
                          </h3>
                          <p className="text-xs sm:text-sm text-gray-500 mb-2 sm:mb-3">
                            {Number(item.product_price).toFixed(0)} FCFA / {item.product_unit}
                          </p>

                          <div className="flex flex-col gap-2">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0">
                              <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden">
                                <button
                                  onClick={() => handleUpdateQuantity(item.product_id, item.quantity - 1)}
                                  className="px-2 sm:px-3 py-1.5 sm:py-2 hover:bg-gray-100 transition-colors cursor-pointer"
                                >
                                  <i className="ri-subtract-line text-gray-600 text-sm sm:text-base"></i>
                                </button>
                                <span className="px-3 sm:px-4 py-1.5 sm:py-2 border-x border-gray-300 font-medium text-sm sm:text-base">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() => handleUpdateQuantity(item.product_id, item.quantity + 1)}
                                  className="px-2 sm:px-3 py-1.5 sm:py-2 hover:bg-gray-100 transition-colors cursor-pointer"
                                >
                                  <i className="ri-add-line text-gray-600 text-sm sm:text-base"></i>
                                </button>
                              </div>

                              <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto justify-between sm:justify-end">
                                <span className="text-lg sm:text-xl font-bold text-[#FF6B35]">
                                  {(Number(item.product_price) * item.quantity).toFixed(0)} FCFA
                                </span>
                                <button
                                  onClick={() => handleRemoveItem(item.product_id)}
                                  className="w-8 h-8 sm:w-10 sm:h-10 text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
                                >
                                  <i className="ri-delete-bin-line text-lg sm:text-xl"></i>
                                </button>
                              </div>
                            </div>
                            {cartErrors[item.product_id] && (
                              <div className="p-2 bg-red-50 border border-red-200 rounded-lg">
                                <div className="flex items-center justify-between">
                                  <p className="text-red-600 text-sm">{cartErrors[item.product_id]}</p>
                                  <button
                                    onClick={() => {
                                      if (cartErrors[item.product_id]?.includes('mise à jour')) {
                                        handleUpdateQuantity(item.product_id, item.quantity);
                                      } else if (cartErrors[item.product_id]?.includes('suppression')) {
                                        handleRemoveItem(item.product_id);
                                      }
                                    }}
                                    className="ml-2 px-2 py-1 bg-red-100 text-red-700 text-xs rounded hover:bg-red-200 transition-colors cursor-pointer"
                                  >
                                    <i className="ri-refresh-line mr-1"></i>
                                    Réessayer
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => navigate('/')}
                  className="mt-3 sm:mt-4 text-[#FF6B35] hover:text-[#E55A24] font-medium flex items-center gap-2 cursor-pointer whitespace-nowrap text-sm sm:text-base"
                >
                  <i className="ri-arrow-left-line"></i>
                  Continuer mes achats
                </button>
              </div>

              <div className="lg:col-span-1">
                {/* Code promo */}
                {!appliedPromo && (
                  <div className="bg-white rounded-xl shadow-md p-4 sm:p-6 mb-4">
                    <h3 className="text-lg font-bold text-gray-800 mb-4">Code promo</h3>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                        placeholder="Entrez votre code"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                        onKeyPress={(e) => e.key === 'Enter' && handleApplyPromo()}
                      />
                      <button
                        onClick={handleApplyPromo}
                        disabled={promoLoading || !promoCode.trim()}
                        className="px-4 py-2 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56F03] disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium text-sm"
                      >
                        {promoLoading ? '...' : 'Appliquer'}
                      </button>
                    </div>
                    {promoError && (
                      <p className="text-red-600 text-sm mt-2">{promoError}</p>
                    )}
                  </div>
                )}

                {appliedPromo && (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4 sm:p-6 mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-lg font-bold text-green-800">Code appliqué</h3>
                      <button
                        onClick={handleRemovePromo}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        <i className="ri-close-line"></i>
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-green-700 font-medium">{appliedPromo.code}</span>
                      <span className="text-green-700 font-bold">-{appliedPromo.discount_amount.toFixed(0)} FCFA</span>
                    </div>
                  </div>
                )}

                <div className="bg-white rounded-xl shadow-md p-4 sm:p-6 lg:sticky lg:top-24">
                  <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-4 sm:mb-6">Récapitulatif</h2>

                  <div className="space-y-2 sm:space-y-3 mb-4 sm:mb-6">
                    <div className="flex items-center justify-between text-gray-600 text-sm sm:text-base">
                      <span>Sous-total</span>
                      <span className="font-medium">{subtotal.toFixed(0)} FCFA</span>
                    </div>
                    {discount > 0 && (
                      <div className="flex items-center justify-between text-green-600 text-sm sm:text-base">
                        <span>Remise ({appliedPromo?.code})</span>
                        <span className="font-medium">-{discount.toFixed(0)} FCFA</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-gray-600 text-sm sm:text-base">
                      <span>Livraison</span>
                      <span className="font-medium">{deliveryFee.toFixed(0)} FCFA</span>
                    </div>
                  </div>

                  <div className="border-t border-gray-200 pt-3 sm:pt-4 mb-4 sm:mb-6">
                    <div className="flex items-center justify-between">
                      <span className="text-base sm:text-lg font-bold text-gray-800">Total</span>
                      <span className="text-xl sm:text-2xl font-bold text-[#FF6B35]">{total.toFixed(0)} FCFA</span>
                    </div>
                  </div>

                  <button
                    onClick={handleCheckout}
                    className="w-full bg-[#FF6B35] text-white py-2.5 sm:py-3 rounded-lg hover:bg-[#E55A24] transition-colors font-medium cursor-pointer whitespace-nowrap mb-2 sm:mb-3 text-sm sm:text-base"
                  >
                    <i className="ri-secure-payment-line mr-1 sm:mr-2"></i>
                    Passer la commande
                  </button>

                  <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-gray-500">
                    <i className="ri-shield-check-line text-[#FF6B35]"></i>
                    <span>Paiement 100% sécurisé</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
