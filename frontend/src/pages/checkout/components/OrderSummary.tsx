import type { ReactNode } from 'react';
import { Lock } from 'lucide-react';
import type { CartItem } from '../../../store/useCartStore';
import { formatPrice, sizedImage } from '../../../lib/product';
import { ActionButton } from '../../../components/ui/Form';
import { MINIMUM_ORDER_AMOUNT } from '../deliveryZones';
import type { AppliedPromo } from './PromoCodeBox';

interface OrderSummaryProps {
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  delivery: boolean;
  promo: AppliedPromo | null;
  total: number;
  loading: boolean;
  promoBox: ReactNode;
  onConfirm: () => void;
}

export default function OrderSummary({ items, subtotal, deliveryFee, delivery, promo, total, loading, promoBox, onConfirm }: OrderSummaryProps) {
  const belowMinimum = total < MINIMUM_ORDER_AMOUNT;

  return (
    <aside aria-label="Votre commande" className="rounded-3xl bg-white p-6 ring-1 ring-gray-900/5 lg:sticky lg:top-24">
      <h2 className="text-lg font-bold">Votre commande</h2>

      <ul className="mt-5 max-h-72 space-y-4 overflow-y-auto pr-1">
        {items.map((item) => (
          <li key={item.product_id} className="flex gap-3">
            <span className="relative shrink-0">
              {item.product_image ? (
                <img src={sizedImage(item.product_image, 120)} alt="" className="h-14 w-14 rounded-xl object-cover" />
              ) : (
                <span className="block h-14 w-14 rounded-xl bg-gray-100" />
              )}
              <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-gray-900 px-1 text-[11px] font-bold text-white">
                {item.quantity}
              </span>
            </span>
            <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
              <p className="line-clamp-2 text-sm font-medium text-gray-900">{item.product_name}</p>
              <p className="shrink-0 text-sm font-semibold text-gray-900">{formatPrice(item.product_price * item.quantity)}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6 border-t border-gray-100 pt-5">{promoBox}</div>

      <dl className="mt-6 space-y-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-gray-600">Sous-total</dt>
          <dd className="font-medium text-gray-900">{formatPrice(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-gray-600">Livraison</dt>
          <dd className="font-medium text-gray-900">
            {!delivery ? 'Gratuit (retrait)' : deliveryFee ? formatPrice(deliveryFee) : 'Choisissez une zone'}
          </dd>
        </div>
        {promo && (
          <div className="flex justify-between text-emerald-700">
            <dt>Remise ({promo.code})</dt>
            <dd className="font-medium">−{formatPrice(promo.discount_amount)}</dd>
          </div>
        )}
        <div className="flex justify-between border-t border-gray-100 pt-4 text-base">
          <dt className="font-semibold text-gray-900">Total</dt>
          <dd className="text-xl font-bold text-gray-900">{formatPrice(total)}</dd>
        </div>
      </dl>

      <ActionButton type="button" onClick={onConfirm} disabled={belowMinimum} loading={loading} loadingLabel="Traitement…" className="mt-6">
        {belowMinimum
          ? `Minimum ${formatPrice(MINIMUM_ORDER_AMOUNT)}`
          : delivery
            ? `Payer ${formatPrice(total)}`
            : 'Confirmer la commande'}
      </ActionButton>

      <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-gray-500">
        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
        {delivery ? 'Paiement sécurisé via PayTech' : 'Vous réglerez au retrait'}
      </p>
    </aside>
  );
}
