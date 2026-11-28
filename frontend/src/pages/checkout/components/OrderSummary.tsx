import type { ReactNode } from 'react';
import type { CartItem } from '../../../store/useCartStore';
import { MINIMUM_ORDER_AMOUNT } from '../deliveryZones';
import type { AppliedPromo } from './PromoCodeBox';

interface OrderSummaryProps {
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  promo: AppliedPromo | null;
  total: number;
  loading: boolean;
  promoBox: ReactNode;
  onConfirm: () => void;
}

export default function OrderSummary({
  items,
  subtotal,
  deliveryFee,
  promo,
  total,
  loading,
  promoBox,
  onConfirm,
}: OrderSummaryProps) {
  const belowMinimum = total < MINIMUM_ORDER_AMOUNT;

  return (
    <div className="bg-white rounded-xl shadow-md p-6 sticky top-24">
      <h2 className="text-xl font-bold text-gray-800 mb-6">Résumé de la commande</h2>

      <div className="space-y-4 mb-6">
        {items.map((item) => (
          <div key={item.product_id} className="flex gap-3">
            <div className="w-16 h-16 flex-shrink-0">
              <img src={item.product_image} alt={item.product_name} className="w-full h-full object-cover object-top rounded-lg" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-medium text-gray-800 line-clamp-2 mb-1">{item.product_name}</h3>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500">Qté: {item.quantity}</span>
                <span className="text-sm font-semibold text-brand">
                  {(item.product_price * item.quantity).toFixed(0)} FCFA
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {promoBox}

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
        {promo && (
          <div className="flex justify-between text-sm text-green-600">
            <span>Remise ({promo.code})</span>
            <span className="font-medium">-{promo.discount_amount.toFixed(0)} FCFA</span>
          </div>
        )}
      </div>

      <div className="border-t border-gray-200 pt-4 mb-6">
        <div className="flex justify-between items-center">
          <span className="text-lg font-bold text-gray-800">Total</span>
          <span className="text-2xl font-bold text-brand">{total.toFixed(0)} FCFA</span>
        </div>
      </div>

      <button
        onClick={onConfirm}
        disabled={belowMinimum || loading}
        className="w-full bg-brand text-white py-4 rounded-lg hover:bg-brand-hover disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-semibold cursor-pointer whitespace-nowrap text-base"
      >
        {loading ? (
          <>
            <i className="ri-loader-4-line mr-2 animate-spin"></i>
            Traitement en cours...
          </>
        ) : (
          <>
            <i className="ri-check-line mr-2"></i>
            {belowMinimum ? `Minimum ${MINIMUM_ORDER_AMOUNT.toLocaleString('fr-FR')} CFA requis` : 'Confirmer la commande'}
          </>
        )}
      </button>

      <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-500">
        <i className="ri-lock-line"></i>
        <span>Paiement 100% sécurisé</span>
      </div>
    </div>
  );
}
