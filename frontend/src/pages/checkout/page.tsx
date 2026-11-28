import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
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
  const { items: cart, getTotalPrice, clearCart } = useCartStore();
  const { user } = useAuthStore();
  const { showError } = usePopup();

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodOption[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [pickupAvailable, setPickupAvailable] = useState(true);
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

  // Moyens de paiement activés par l'admin (Paramètres > Paiements)
  useEffect(() => {
    const applyMethods = (methods: PaymentMethodOption[], pickupEnabled = true) => {
      const online = methods.filter((m) => ONLINE_PAYMENT_IDS.includes(m.id));
      setPaymentMethods(online);
      setPaymentMethod(online[0]?.id ?? '');
      setPickupAvailable(pickupEnabled);
      // Retrait désactivé : la livraison à domicile devient le seul choix
      if (!pickupEnabled) setFormData((prev) => ({ ...prev, deliveryOption: true }));
    };

    apiRequest<{ data?: { methods?: PaymentMethodOption[]; settings?: { cashEnabled?: boolean } } }>('/payment-settings', { skipAuth: true })
      .then((response) =>
        applyMethods(response.data?.methods ?? FALLBACK_PAYMENT_METHODS, response.data?.settings?.cashEnabled !== false)
      )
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
    // La remise dépend du total livraison comprise : un code déjà appliqué doit être revalidé
    if ((field === 'deliveryOption' || field === 'deliveryZone') && appliedPromoCode) {
      setAppliedPromoCode(null);
      setPromoCodeError('La livraison a changé : appliquez de nouveau votre code promo.');
    }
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
      <SEOHead title="Commande - IKIGAÏ Market" description="Finalisez votre commande IKIGAÏ Market" />
      <CommonNavbar />

      <main id="contenu" className="site-container pt-6 sm:pt-10">
        <Link to="/cart" className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Retour au panier
        </Link>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Finaliser la commande</h1>

        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_24rem]">
          <div className="space-y-6">
            <DeliveryOptions formData={formData} errors={errors} onChange={handleInputChange} pickupAvailable={pickupAvailable} />
            <PaymentMethodPicker
              enabled={formData.deliveryOption}
              methods={paymentMethods}
              selected={paymentMethod}
              onSelect={setPaymentMethod}
            />
          </div>

          <OrderSummary
            items={cart}
            subtotal={subtotal}
            deliveryFee={deliveryFee}
            delivery={formData.deliveryOption}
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
      </main>

      <Footer />
    </>
  );
}
