import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from 'store/useCartStore';
import { useAuthStore } from 'store/useAuthStore';
import { usePopup } from '@/hooks/usePopup';
import { apiRequest } from 'lib/apiClient';
import SEOHead from 'components/SEOHead';
import CommonNavbar from 'components/CommonNavbar';
import Footer from 'pages/home/components/Footer';
import {
  FALLBACK_PAYMENT_METHODS,
  MINIMUM_ORDER_AMOUNT,
  ONLINE_PAYMENT_IDS,
  getDeliveryFee,
  getZoneLabel,
  type PaymentMethodOption,
} from './deliveryZones';
import DeliveryOptions, { type DeliveryFormData } from './components/DeliveryOptions';
import PaymentMethodPicker from './components/PaymentMethodPicker';
import PromoCodeBox, { type AppliedPromo } from './components/PromoCodeBox';
import OrderSummary from './components/OrderSummary';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items: cart, getTotalPrice, getTotalItems, clearCart } = useCartStore();
  const { user } = useAuthStore();
  const { showError } = usePopup();

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodOption[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<DeliveryFormData>({
    deliveryOption: false,
    deliveryZone: '',
    deliveryAddress: '',
    deliveryNotes: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromoCode, setAppliedPromoCode] = useState<AppliedPromo | null>(null);
  const [promoCodeError, setPromoCodeError] = useState('');

  // Méthodes de paiement en ligne activées par l'admin
  useEffect(() => {
    const applyMethods = (methods: PaymentMethodOption[]) => {
      const online = methods.filter((m) => ONLINE_PAYMENT_IDS.includes(m.id));
      setPaymentMethods(online);
      setPaymentMethod(online[0]?.id ?? '');
    };

    apiRequest<{ data?: { methods?: PaymentMethodOption[] } }>('/payment-settings', { skipAuth: true })
      .then((response) => applyMethods(response.data?.methods ?? FALLBACK_PAYMENT_METHODS))
      .catch((error) => {
        console.error('Erreur chargement méthodes paiement:', error);
        applyMethods(FALLBACK_PAYMENT_METHODS);
      });
  }, []);

  const subtotal = getTotalPrice();
  const deliveryFee = formData.deliveryOption && formData.deliveryZone ? getDeliveryFee(formData.deliveryZone) : 0;
  const subtotalWithDelivery = subtotal + deliveryFee;
  const total = subtotalWithDelivery - (appliedPromoCode?.discount_amount || 0);

  const handleInputChange = (field: keyof DeliveryFormData, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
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
      const response = await apiRequest<{
        data: { promo_code: { code: string }; discount_amount: number; final_amount: number };
      }>('/client/promo-codes/validate', {
        method: 'POST',
        body: JSON.stringify({ code: promoCode.trim().toUpperCase(), order_amount: subtotalWithDelivery }),
      });

      setAppliedPromoCode({
        code: response.data.promo_code.code,
        discount_amount: response.data.discount_amount,
        final_amount: response.data.final_amount,
      });
    } catch (error) {
      setPromoCodeError(error instanceof Error ? error.message : 'Code promo invalide');
      setAppliedPromoCode(null);
    }
  };

  const handleRemovePromoCode = () => {
    setPromoCode('');
    setAppliedPromoCode(null);
    setPromoCodeError('');
  };

  const validateForm = (): Record<string, string> => {
    const newErrors: Record<string, string> = {};
    if (formData.deliveryOption && !formData.deliveryZone) {
      newErrors.deliveryZone = 'La zone de livraison est requise';
    }
    setErrors(newErrors);
    return newErrors;
  };

  const handlePlaceOrder = async () => {
    const validationErrors = validateForm();
    const firstErrorField = Object.keys(validationErrors)[0];
    if (firstErrorField) {
      document
        .querySelector(`[name="${firstErrorField}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (total < MINIMUM_ORDER_AMOUNT) {
      showError(
        'Commande minimum',
        `Le montant minimum est de ${MINIMUM_ORDER_AMOUNT.toLocaleString('fr-FR')} CFA. Votre total actuel est de ${total.toLocaleString('fr-FR')} CFA.`
      );
      return;
    }

    if (formData.deliveryOption && !paymentMethod) {
      showError('Paiement requis', 'Veuillez sélectionner une méthode de paiement.');
      return;
    }

    if (!user) {
      navigate('/login');
      return;
    }

    setIsLoading(true);

    try {
      // Retrait en magasin : paiement sur place
      const effectivePaymentMethod = formData.deliveryOption ? paymentMethod : 'cash_on_delivery';
      const zoneLabel = getZoneLabel(formData.deliveryZone);
      const deliveryAddress = formData.deliveryOption
        ? [zoneLabel, formData.deliveryAddress.trim()].filter(Boolean).join(' - ')
        : '';

      const orderResponse = await apiRequest<{ data: { id: string } }>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          payment_method: effectivePaymentMethod,
          delivery_option: formData.deliveryOption,
          // La zone explicite fait foi côté serveur pour les frais de livraison
          delivery_zone: formData.deliveryOption ? formData.deliveryZone : undefined,
          delivery_address: deliveryAddress,
          delivery_notes: formData.deliveryNotes,
          promo_code: appliedPromoCode?.code || undefined,
          cart_items: cart.map((item) => ({
            product_id: Number(item.product_id),
            product_name: String(item.product_name),
            product_price: Number(item.product_price),
            quantity: Number(item.quantity),
            variant_color: item.variant_color || null,
            variant_size: item.variant_size || null,
            variant_weight: item.variant_weight || null,
          })),
        }),
      });

      const createdOrderId = orderResponse.data.id;

      if (!formData.deliveryOption) {
        clearCart();
        navigate(`/order-confirmation/${createdOrderId}`);
        return;
      }

      const paymentResponse = await apiRequest<{ data: { payment_url?: string } }>('/payments/initialize', {
        method: 'POST',
        body: JSON.stringify({ order_id: createdOrderId, payment_method: paymentMethod }),
      });

      if (paymentResponse.data.payment_url) {
        window.location.href = paymentResponse.data.payment_url;
      } else {
        clearCart();
        navigate(`/order-confirmation/${createdOrderId}`);
      }
    } catch (error) {
      showError(
        'Erreur',
        error instanceof Error ? error.message : 'Une erreur est survenue lors de la création de la commande'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <SEOHead
        title="Paiement - Épicerie en ligne"
        description="Finalisez votre commande en toute sécurité"
        keywords="paiement, commande, livraison, épicerie"
      />

      <div className="min-h-screen bg-gray-50">
        <CommonNavbar cartItemsCount={getTotalItems()} />

        <main className="pt-20 pb-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <button
                onClick={() => navigate('/cart')}
                className="flex items-center gap-2 text-brand hover:text-brand-hover mb-4 cursor-pointer"
              >
                <i className="ri-arrow-left-line text-xl"></i>
                <span className="font-medium">Retour au panier</span>
              </button>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">Finaliser la commande</h1>
              <p className="text-gray-600">Complétez vos informations pour valider votre commande</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <DeliveryOptions formData={formData} errors={errors} onChange={handleInputChange} />
                <PaymentMethodPicker
                  enabled={formData.deliveryOption}
                  methods={paymentMethods}
                  selected={paymentMethod}
                  onSelect={setPaymentMethod}
                />
              </div>

              <div className="lg:col-span-1">
                <OrderSummary
                  items={cart}
                  subtotal={subtotal}
                  deliveryFee={deliveryFee}
                  promo={appliedPromoCode}
                  total={total}
                  loading={isLoading}
                  onConfirm={handlePlaceOrder}
                  promoBox={
                    <PromoCodeBox
                      value={promoCode}
                      error={promoCodeError}
                      applied={appliedPromoCode}
                      onChange={setPromoCode}
                      onApply={handleApplyPromoCode}
                      onRemove={handleRemovePromoCode}
                    />
                  }
                />
              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}
