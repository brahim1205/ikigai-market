import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from 'store/useCartStore';
import { useAuthStore } from 'store/useAuthStore';
import SEOHead from 'components/SEOHead';
import CommonNavbar from 'components/CommonNavbar';
import Footer from 'pages/home/components/Footer';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items: cart, getTotalPrice, clearCart } = useCartStore();
  const { user } = useAuthStore();

  const [cartItemsCount] = useState(3);
  const [paymentMethod, setPaymentMethod] = useState('orange_money');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    deliveryOption: false,
    latitude: 0,
    longitude: 0,
    deliveryAddress: '',
    deliveryNotes: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const subtotal = getTotalPrice();
  const deliveryFee = formData.deliveryOption ? 3000 : 0; // 3000 FCFA pour la livraison à domicile
  const total = subtotal + deliveryFee;
  const minimumOrder = 1000; // Minimum 1000 FCFA

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    // Effacer l'erreur quand l'utilisateur commence à taper
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData(prev => ({
            ...prev,
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          }));
        },
        (error) => {
          console.error('Erreur de géolocalisation:', error);
          setErrors(prev => ({
            ...prev,
            location: 'Impossible d\'obtenir votre position. Veuillez l\'entrer manuellement.'
          }));
        }
      );
    } else {
      setErrors(prev => ({
        ...prev,
        location: 'La géolocalisation n\'est pas supportée par ce navigateur.'
      }));
    }
  };

  useEffect(() => {
    if (formData.deliveryOption) {
      getCurrentLocation();
    }
  }, [formData.deliveryOption]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Validation de la livraison
    if (formData.deliveryOption) {
      if (formData.latitude === 0 || formData.longitude === 0) {
        newErrors.location = 'La géolocalisation est requise pour la livraison';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePlaceOrder = async () => {
    if (!validateForm()) {
      // Faire défiler jusqu'à la première erreur
      const firstErrorField = Object.keys(errors)[0];
      const element = document.querySelector(`[name="${firstErrorField}"]`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    // Vérifier le montant minimum de commande
    if (total < minimumOrder) {
      alert(`Le montant minimum de commande est de ${minimumOrder.toLocaleString()} CFA. Votre total actuel est de ${total.toLocaleString()} CFA.`);
      return;
    }

    // Vérifier que l'utilisateur est connecté
    if (!user) {
      navigate('/login');
      return;
    }

    setIsLoading(true);

    try {
      const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

      // Créer la commande
      const orderResponse = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          payment_method: paymentMethod,
          delivery_option: formData.deliveryOption,
          delivery_latitude: formData.deliveryOption ? formData.latitude : undefined,
          delivery_longitude: formData.deliveryOption ? formData.longitude : undefined,
          delivery_address: formData.deliveryAddress,
          delivery_notes: formData.deliveryNotes,
          cart_items: cart.map(item => ({
            product_id: item.product_id,
            product_name: item.product_name,
            product_price: item.product_price,
            quantity: item.quantity
          }))
        })
      });

      if (!orderResponse.ok) {
        const errorData = await orderResponse.json();
        throw new Error(errorData.error?.message || 'Erreur lors de la création de la commande');
      }

      const orderData = await orderResponse.json();
      const createdOrderId = orderData.data.id;
      setOrderId(createdOrderId);

      // Initialiser le paiement
      const paymentResponse = await fetch(`${API_BASE}/payments/initialize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          order_id: createdOrderId,
          payment_method: paymentMethod
        })
      });

      if (!paymentResponse.ok) {
        const errorData = await paymentResponse.json();
        throw new Error(errorData.error?.message || 'Erreur lors de l\'initialisation du paiement');
      }

      const paymentData = await paymentResponse.json();

      // Rediriger vers l'URL de paiement ou afficher le succès
      if (paymentData.data.payment_url) {
        window.location.href = paymentData.data.payment_url;
      } else {
        // Pour paiement à la livraison
        clearCart();
        setShowSuccessModal(true);
      }
    } catch (error: any) {
      console.error('Erreur lors de la commande:', error);
      alert('Erreur: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccessModal(false);
    navigate('/');
  };

  return (
    <>
      <SEOHead
        title="Paiement - Épicerie en ligne"
        description="Finalisez votre commande en toute sécurité"
        keywords="paiement, commande, livraison, épicerie"
      />

      <div className="min-h-screen bg-gray-50">
        <CommonNavbar cartItemsCount={cartItemsCount} />

        <main className="pt-24 pb-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <button 
                onClick={() => navigate('/cart')}
                className="flex items-center gap-2 text-[#FE7C04] hover:text-[#E56D03] mb-4 cursor-pointer"
              >
                <i className="ri-arrow-left-line text-xl"></i>
                <span className="font-medium">Retour au panier</span>
              </button>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">Finaliser la commande</h1>
              <p className="text-gray-600">Complétez vos informations pour valider votre commande</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                {/* Options de livraison */}
                <div className="bg-white rounded-xl shadow-md p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-[#FEF1E1] rounded-full flex items-center justify-center">
                      <i className="ri-truck-line text-xl text-[#FE7C04]"></i>
                    </div>
                    <h2 className="text-xl font-bold text-gray-800">Options de livraison</h2>
                  </div>

                  <div className="space-y-4">
                    <div
                      onClick={() => handleInputChange('deliveryOption', false)}
                      className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                        !formData.deliveryOption ? 'border-[#FE7C04] bg-[#FEF1E1]' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          !formData.deliveryOption ? 'border-[#FE7C04]' : 'border-gray-300'
                        }`}>
                          {!formData.deliveryOption && (
                            <div className="w-3 h-3 bg-[#FE7C04] rounded-full"></div>
                          )}
                        </div>
                        <div>
                          <span className="font-medium text-gray-800">Retrait en magasin</span>
                          <p className="text-sm text-gray-600">Économisez 3000 FCFA sur les frais de livraison</p>
                        </div>
                      </div>
                    </div>

                    <div
                      onClick={() => handleInputChange('deliveryOption', true)}
                      className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                        formData.deliveryOption ? 'border-[#FE7C04] bg-[#FEF1E1]' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          formData.deliveryOption ? 'border-[#FE7C04]' : 'border-gray-300'
                        }`}>
                          {formData.deliveryOption && (
                            <div className="w-3 h-3 bg-[#FE7C04] rounded-full"></div>
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-gray-800">Livraison à domicile</span>
                            <span className="text-sm font-semibold text-[#FE7C04]">+3000 FCFA</span>
                          </div>
                          <p className="text-sm text-gray-600">Livraison dans un délai de 2-3 jours</p>
                        </div>
                      </div>
                    </div>

                    {formData.deliveryOption && (
                      <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-2 mb-3">
                          <i className="ri-map-pin-line text-[#FE7C04]"></i>
                          <span className="text-sm font-medium text-gray-700">Adresse de livraison</span>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Géolocalisation <span className="text-red-500">*</span>
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={`${formData.latitude.toFixed(6)}, ${formData.longitude.toFixed(6)}`}
                                readOnly
                                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg bg-gray-100 text-sm"
                                placeholder="Cliquez pour obtenir votre position"
                              />
                              <button
                                type="button"
                                onClick={getCurrentLocation}
                                className="px-4 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors"
                              >
                                <i className="ri-map-pin-line"></i>
                              </button>
                            </div>
                            {errors.location && (
                              <p className="text-red-500 text-xs mt-1">{errors.location}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Adresse précise (optionnel)
                            </label>
                            <input
                              type="text"
                              name="deliveryAddress"
                              value={formData.deliveryAddress}
                              onChange={(e) => handleInputChange('deliveryAddress', e.target.value)}
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                              placeholder="Ex: Villa 123, rue de la paix"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Instructions de livraison (optionnel)
                            </label>
                            <textarea
                              name="deliveryNotes"
                              value={formData.deliveryNotes}
                              onChange={(e) => handleInputChange('deliveryNotes', e.target.value)}
                              rows={3}
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm resize-none"
                              placeholder="Ex: Sonnez à l'interphone, code d'accès..."
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Méthode de paiement */}
                <div className="bg-white rounded-xl shadow-md p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-[#FEF1E1] rounded-full flex items-center justify-center">
                      <i className="ri-bank-card-line text-xl text-[#FE7C04]"></i>
                    </div>
                    <h2 className="text-xl font-bold text-gray-800">Méthode de paiement</h2>
                  </div>

                  <div className="space-y-4">
                    <div
                      onClick={() => setPaymentMethod('orange_money')}
                      className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                        paymentMethod === 'orange_money' ? 'border-[#FE7C04] bg-[#FEF1E1]' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          paymentMethod === 'orange_money' ? 'border-[#FE7C04]' : 'border-gray-300'
                        }`}>
                          {paymentMethod === 'orange_money' && (
                            <div className="w-3 h-3 bg-[#FE7C04] rounded-full"></div>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center border border-gray-200">
                            <img
                              src="/src/assets/images/om.png"
                              alt="Orange Money"
                              className="w-8 h-8 object-contain"
                            />
                          </div>
                          <div>
                            <span className="font-medium text-gray-800">Orange Money</span>
                            <p className="text-sm text-gray-600">Paiement mobile sécurisé</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div
                      onClick={() => setPaymentMethod('wave')}
                      className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                        paymentMethod === 'wave' ? 'border-[#FE7C04] bg-[#FEF1E1]' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          paymentMethod === 'wave' ? 'border-[#FE7C04]' : 'border-gray-300'
                        }`}>
                          {paymentMethod === 'wave' && (
                            <div className="w-3 h-3 bg-[#FE7C04] rounded-full"></div>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center border border-gray-200">
                            <img
                              src="/src/assets/images/wave.png"
                              alt="Wave"
                              className="w-8 h-8 object-contain"
                            />
                          </div>
                          <div>
                            <span className="font-medium text-gray-800">Wave</span>
                            <p className="text-sm text-gray-600">Paiement mobile instantané</p>
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              </div>

              {/* Résumé de la commande */}
              <div className="lg:col-span-1">
                <div className="bg-white rounded-xl shadow-md p-6 sticky top-24">
                  <h2 className="text-xl font-bold text-gray-800 mb-6">Résumé de la commande</h2>

                  <div className="space-y-4 mb-6">
                    {cart.map((item) => (
                      <div key={item.product_id} className="flex gap-3">
                        <div className="w-16 h-16 flex-shrink-0">
                          <img
                            src={item.product_image}
                            alt={item.product_name}
                            className="w-full h-full object-cover object-top rounded-lg"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-medium text-gray-800 line-clamp-2 mb-1">
                            {item.product_name}
                          </h3>
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-500">Qté: {item.quantity}</span>
                            <span className="text-sm font-semibold text-[#FE7C04]">
                              {(item.product_price * item.quantity).toFixed(0)} FCFA
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-gray-200 pt-4 space-y-3 mb-6">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Sous-total</span>
                      <span className="font-medium text-gray-800">{subtotal.toFixed(0)} FCFA</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Frais de livraison</span>
                      <span className="font-medium text-gray-800">
                        {deliveryFee === 0 ? 'Retrait en magasin' : `${deliveryFee.toFixed(0)} FCFA`}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-gray-200 pt-4 mb-6">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-bold text-gray-800">Total</span>
                      <span className="text-2xl font-bold text-[#FE7C04]">{total.toFixed(0)} FCFA</span>
                    </div>
                  </div>

                  <button
                    onClick={handlePlaceOrder}
                    disabled={total < minimumOrder || isLoading}
                    className="w-full bg-[#FE7C04] text-white py-4 rounded-lg hover:bg-[#E56D03] disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-semibold cursor-pointer whitespace-nowrap text-base"
                  >
                    {isLoading ? (
                      <>
                        <i className="ri-loader-4-line mr-2 animate-spin"></i>
                        Traitement en cours...
                      </>
                    ) : (
                      <>
                        <i className="ri-check-line mr-2"></i>
                        {total < minimumOrder ? `Minimum ${minimumOrder.toLocaleString()} CFA requis` : 'Confirmer la commande'}
                      </>
                    )}
                  </button>

                  <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-500">
                    <i className="ri-lock-line"></i>
                    <span>Paiement 100% sécurisé</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
        
        <Footer />

        {/* Modal de succès */}
        {showSuccessModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-8 animate-fade-in">
              <div className="flex items-center justify-center w-20 h-20 bg-[#FE7C04]/10 rounded-full mx-auto mb-6">
                <i className="ri-check-line text-5xl text-[#FE7C04]"></i>
              </div>

              <h3 className="text-2xl font-bold text-gray-800 text-center mb-3">
                Commande confirmée !
              </h3>
              <p className="text-gray-600 text-center mb-2">
                Votre commande #{orderId} a été enregistrée avec succès.
              </p>
              <p className="text-sm text-gray-500 text-center mb-6">
                Nous vous contacterons au <strong>{user?.phone}</strong> pour confirmer les détails
              </p>

              <div className="bg-[#FEF1E1] border border-[#FE7C04] rounded-lg p-4 mb-6">
                <div className="flex items-start gap-3">
                  {formData.deliveryOption ? (
                    <>
                      <i className="ri-truck-line text-2xl text-[#FE7C04] mt-1"></i>
                      <div>
                        <p className="text-sm font-medium text-[#FE7C04] mb-1">
                          Livraison à domicile
                        </p>
                        <p className="text-xs text-[#FE7C04]">
                          Votre commande sera livrée dans 2-3 jours ouvrables
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <i className="ri-store-line text-2xl text-[#FE7C04] mt-1"></i>
                      <div>
                        <p className="text-sm font-medium text-[#FE7C04] mb-1">
                          Retrait en magasin
                        </p>
                        <p className="text-xs text-[#FE7C04]">
                          Vous serez contacté pour organiser le retrait
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <button
                onClick={handleSuccessClose}
                className="w-full px-6 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-medium cursor-pointer whitespace-nowrap"
              >
                Retour à l'accueil
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
