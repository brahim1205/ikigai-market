import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from 'store/useCartStore';
import { useAuthStore } from 'store/useAuthStore';
import { usePopup } from '@/hooks/usePopup';
import { apiRequest } from 'lib/apiClient';
import SEOHead from 'components/SEOHead';
import CommonNavbar from 'components/CommonNavbar';
import Footer from 'pages/home/components/Footer';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items: cart, getTotalPrice, clearCart } = useCartStore();
  const { user } = useAuthStore();
  const { showError } = usePopup();

  // Get cart items count from store - use dynamic value instead of hardcoded
  const { getTotalItems } = useCartStore();
  const cartItemsCount = getTotalItems();
  const [paymentMethod, setPaymentMethod] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);

  // Méthodes de paiement chargées depuis les paramètres admin
  const [paymentMethods, setPaymentMethods] = useState<Array<{
    id: string;
    name: string;
    description: string;
    icon: string;
    image?: string;
  }>>([]);

  // Charger les méthodes de paiement depuis l'API
  useEffect(() => {
    const fetchPaymentMethods = async () => {
      try {
        const response: any = await apiRequest('/payment-settings', { skipAuth: true });
        if (response?.data?.methods) {
          setPaymentMethods(response.data.methods);
          // Sélectionner la première méthode par défaut
          if (response.data.methods.length > 0) {
            setPaymentMethod(response.data.methods[0].id);
          }
        }
      } catch (error) {
        console.error('Erreur chargement méthodes paiement:', error);
        // Fallback: méthodes par défaut
        setPaymentMethods([
          { id: 'orange_money', name: 'Orange Money', description: 'Paiement mobile sécurisé', icon: 'ri-mobile-line', image: '/images/om.png' },
          { id: 'wave', name: 'Wave', description: 'Paiement mobile instantané', icon: 'ri-pay-fill', image: '/images/wave.png' }
        ]);
        setPaymentMethod('orange_money');
      }
    };

    fetchPaymentMethods();
  }, []);

  const [formData, setFormData] = useState({
    deliveryOption: false,
    deliveryZone: '',
    deliveryAddress: '',
    deliveryNotes: ''
  });

  const [promoCode, setPromoCode] = useState('');
  const [appliedPromoCode, setAppliedPromoCode] = useState<{
    code: string;
    discount_amount: number;
    final_amount: number;
  } | null>(null);
  const [promoCodeError, setPromoCodeError] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});

  const subtotal = getTotalPrice();

  // Calcul dynamique des frais de livraison basé sur la zone sélectionnée
  const getDeliveryFee = () => {
    if (!formData.deliveryOption || !formData.deliveryZone) return 0;

    const zones: Record<string, number> = {
      'guediawaye': 1000,
      'parcelle': 1500,
      'pikine': 1500,
      'apixe': 1500,
      'keur massar': 2000,
      'sacré cœur': 2000,
      'mariste': 2500,
      'diamaguene': 2500,
      'petit mbao': 2500,
      'sicap mbao': 3000,
      'centre ville': 3000,
      'rufisque': 3000,
      'diamniadio': 3500,
      'autre': 3000,
    };

    return zones[formData.deliveryZone.toLowerCase()] || 3000;
  };

  const deliveryFee = getDeliveryFee();
  const subtotalWithDelivery = subtotal + deliveryFee;
  const discountAmount = appliedPromoCode?.discount_amount || 0;
  const total = subtotalWithDelivery - discountAmount;
  const minimumOrder = 500; // Minimum 1000 FCFA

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

  const handleApplyPromoCode = async () => {
    if (!promoCode.trim()) {
      setPromoCodeError('Veuillez saisir un code promo');
      return;
    }

    try {
      setPromoCodeError('');
      const response: any = await apiRequest('/client/promo-codes/validate', {
        method: 'POST',
        body: JSON.stringify({
          code: promoCode.trim().toUpperCase(),
          order_amount: subtotalWithDelivery
        })
      });

      setAppliedPromoCode({
        code: response.data.promo_code.code,
        discount_amount: response.data.discount_amount,
        final_amount: response.data.final_amount
      });
    } catch (error: any) {
      setPromoCodeError(error.message || 'Code promo invalide');
      setAppliedPromoCode(null);
    }
  };

  const handleRemovePromoCode = () => {
    setPromoCode('');
    setAppliedPromoCode(null);
    setPromoCodeError('');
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
          // Error silently ignored;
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
      if (!formData.deliveryZone) {
        newErrors.deliveryZone = 'La zone de livraison est requise';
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
      showError('Commande minimum', `Le montant minimum est de ${minimumOrder.toLocaleString()} CFA. Votre total actuel est de ${total.toLocaleString()} CFA.`);
      return;
    }

    // Vérifier la méthode de paiement pour livraison à domicile
    if (formData.deliveryOption && !paymentMethod) {
      showError('Paiement requis', 'Veuillez sélectionner une méthode de paiement.');
      return;
    }

    // Vérifier que l'utilisateur est connecté
    if (!user) {
      navigate('/login');
      return;
    }

    setIsLoading(true);

    try {
      // Pour retrait en magasin, utiliser cash_on_delivery par défaut
      const effectivePaymentMethod = !formData.deliveryOption ? 'cash_on_delivery' : (paymentMethod || 'cash_on_delivery');
      
      // Créer la commande avec apiRequest (gère automatiquement le refresh des tokens)
      const orderResponse: any = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          payment_method: effectivePaymentMethod,
          delivery_option: formData.deliveryOption === true,
          delivery_address: formData.deliveryAddress || '',
          delivery_notes: formData.deliveryNotes || '',
          promo_code: appliedPromoCode?.code || undefined,
          cart_items: (cart || []).map((item: any) => ({
            product_id: Number(item.product_id),
            product_name: String(item.product_name),
            product_price: Number(item.product_price),
            quantity: Number(item.quantity),
            variant_color: item.variant_color || null,
            variant_size: item.variant_size || null,
            variant_weight: item.variant_weight || null
          }))
        })
      });

      const createdOrderId = orderResponse.data.id;
      setOrderId(createdOrderId);

      // Pour retrait en magasin - pas de paiement en ligne nécessaire
      if (!formData.deliveryOption) {
        // Confirmer la commande sans paiement en ligne
        clearCart();
        navigate(`/order-confirmation/${createdOrderId}`);
        return;
      }

      // Initialiser le paiement avec apiRequest (gère automatiquement le refresh des tokens)
      const paymentResponse: any = await apiRequest('/payments/initialize', {
        method: 'POST',
        body: JSON.stringify({
          order_id: createdOrderId,
          payment_method: paymentMethod
        })
      });

      // Rediriger vers l'URL de paiement ou afficher le succès
      if (paymentResponse.data.payment_url) {
        window.location.href = paymentResponse.data.payment_url;
      } else {
        // Pour paiement à la livraison - redirection vers page de confirmation
        clearCart();
        navigate(`/order-confirmation/${createdOrderId}`);
      }
    } catch (error: any) {
      showError('Erreur', error.message || 'Une erreur est survenue lors de la création de la commande');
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

        <main className="pt-20 pb-10">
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
                            {formData.deliveryZone && (
                              <span className="text-sm font-semibold text-[#FE7C04]">
                                +{(() => {
                                  const zones: Record<string, number> = {
                                    'guediawaye': 1000,
                                    'parcelle': 1500,
                                    'pikine': 1500,
                                    'apixe': 1500,
                                    'keur massar': 2000,
                                    'sacré cœur': 2000,
                                    'mariste': 2500,
                                    'diamaguene': 2500,
                                    'petit mbao': 2500,
                                    'sicap mbao': 3000,
                                    'centre ville': 3000,
                                    'rufisque': 3000,
                                    'diamniadio': 3500,
                                    'autre': 3000,
                                  };
                                  return zones[formData.deliveryZone.toLowerCase()] || 3000;
                                })()} FCFA
                              </span>
                            )}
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
                              Zone de livraison <span className="text-red-500">*</span>
                            </label>
                            <select
                              name="deliveryZone"
                              value={formData.deliveryZone || ''}
                              onChange={(e) => {
                                const zone = e.target.value;
                                handleInputChange('deliveryZone', zone);
                                handleInputChange('deliveryAddress', zone);
                              }}
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                            >
                              <option value="">Sélectionnez votre zone</option>
                              <option value="guediawaye">Guediawaye - 1000 FCFA</option>
                              <option value="parcelle">Parcelle - 1500 FCFA</option>
                              <option value="pikine">Pikine - 1500 FCFA</option>
                              <option value="apixe">Apixe - 1500 FCFA</option>
                              <option value="keur massar">Keur Massar - 2000 FCFA</option>
                              <option value="sacré cœur">Sacré Cœur - 2000 FCFA</option>
                              <option value="mariste">Mariste - 2500 FCFA</option>
                              <option value="diamaguene">Diamaguene - 2500 FCFA</option>
                              <option value="petit mbao">Petit Mbao - 2500 FCFA</option>
                              <option value="sicap mbao">Sicap Mbao - 3000 FCFA</option>
                              <option value="centre ville">Centre Ville - 3000 FCFA</option>
                              <option value="rufisque">Rufisque - 3000 FCFA</option>
                              <option value="diamniadio">Diamniadio - 3500 FCFA</option>
                              <option value="autre">Autre zone - 3000 FCFA</option>
                            </select>
                            {errors.deliveryZone && (
                              <p className="text-red-500 text-xs mt-1">{errors.deliveryZone}</p>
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

                {/* Méthode de paiement - Afficher seulement si livraison à domicile est sélectionnée */}
                {formData.deliveryOption ? (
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
                              src="/images/om.png"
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
                              src="/images/wave.png"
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
                ) : (
                  <div className="bg-gray-50 rounded-xl p-6 text-center">
                    <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-3">
                      <i className="ri-lock-line text-xl text-gray-400"></i>
                    </div>
                    <p className="text-gray-500 text-sm">
                      Sélectionnez d'abord la livraison à domicile pour voir les méthodes de paiement
                    </p>
                  </div>
                )}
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

                  {/* Code promo */}
                  <div className="border-t border-gray-200 pt-4 mb-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-8 h-8 bg-[#FEF1E1] rounded-full flex items-center justify-center">
                        <i className="ri-coupon-line text-sm text-[#FE7C04]"></i>
                      </div>
                      <span className="text-sm font-medium text-gray-700">Code promo</span>
                    </div>

                    {!appliedPromoCode ? (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={promoCode}
                            onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                            placeholder="Saisir votre code promo"
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                          />
                          <button
                            onClick={handleApplyPromoCode}
                            className="px-4 py-2 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors text-sm font-medium cursor-pointer"
                          >
                            Appliquer
                          </button>
                        </div>
                        {promoCodeError && (
                          <p className="text-red-500 text-xs">{promoCodeError}</p>
                        )}
                      </div>
                    ) : (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <i className="ri-check-line text-green-600"></i>
                            <span className="text-sm font-medium text-green-800">
                              Code {appliedPromoCode.code} appliqué
                            </span>
                          </div>
                          <button
                            onClick={handleRemovePromoCode}
                            className="text-red-500 hover:text-red-700 text-sm cursor-pointer"
                          >
                            <i className="ri-close-line"></i>
                          </button>
                        </div>
                        <p className="text-xs text-green-600 mt-1">
                          Économie de {appliedPromoCode.discount_amount.toFixed(0)} FCFA
                        </p>
                      </div>
                    )}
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
                    {appliedPromoCode && (
                      <div className="flex justify-between text-sm text-green-600">
                        <span>Remise ({appliedPromoCode.code})</span>
                        <span className="font-medium">-{appliedPromoCode.discount_amount.toFixed(0)} FCFA</span>
                      </div>
                    )}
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
