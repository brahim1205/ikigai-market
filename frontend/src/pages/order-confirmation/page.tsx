import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';
import { apiRequest } from '../../lib/apiClient';
import { ApiResponse } from '../../services/authService';
import { formatPrice } from '../../lib/product';
import { orderStatus, paymentMethodLabel, paymentStatus, shortOrderId } from '../../lib/order';
import SEOHead from '../../components/SEOHead';
import CommonNavbar from '../../components/CommonNavbar';
import Footer from '../home/components/Footer';

interface Order {
  id: string;
  total: number | string;
  status: string;
  payment_method: string;
  payment_status: string;
  delivery_address?: string;
  created_at: string;
  order_items: Array<{ id: string; product_name: string; quantity: number; price: number | string; total: number | string }>;
}

export default function OrderConfirmationPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const clearCart = useCartStore((s) => s.clearCart);

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!orderId) return;

    setLoading(true);
    apiRequest<ApiResponse<{ order: Order }>>(`/orders/${orderId}`, { method: 'GET' })
      .then((response) => {
        if (response.success && response.data) {
          const data = ((response.data as any).order || response.data) as Order;
          setOrder(data);
          // Le panier n'est vidé que si la commande n'a pas été annulée (paiement abandonné)
          if (data.status !== 'cancelled') clearCart();
        } else {
          setError((response as any).error?.message || 'Commande introuvable.');
        }
      })
      .catch((err: Error) => setError(err.message || 'La commande n’a pas pu être chargée.'))
      .finally(() => setLoading(false));
  }, [orderId, user, navigate, clearCart]);

  const cancelled = order?.status === 'cancelled';

  return (
    <>
      <SEOHead title="Confirmation de commande - IKIGAÏ Market" description="Récapitulatif de votre commande" />
      <CommonNavbar />

      <main id="contenu" className="site-container max-w-2xl pt-10 sm:pt-16">
        {loading ? (
          <div className="space-y-4" aria-busy="true">
            <div className="mx-auto h-16 w-16 animate-pulse rounded-full bg-gray-100" />
            <div className="mx-auto h-8 w-2/3 animate-pulse rounded bg-gray-100" />
            <div className="h-64 animate-pulse rounded-3xl bg-gray-100" />
          </div>
        ) : error || !order ? (
          <div className="text-center">
            <h1 className="text-2xl font-bold">Commande introuvable</h1>
            <p className="mt-2 text-gray-500">{error}</p>
            <Link to="/account" className="mt-6 inline-flex h-12 items-center rounded-full bg-gray-900 px-6 text-sm font-semibold text-white hover:bg-gray-800">
              Voir mes commandes
            </Link>
          </div>
        ) : (
          <>
            <div className="text-center">
              <span
                className={`mx-auto grid h-16 w-16 place-items-center rounded-full ${cancelled ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}
              >
                {cancelled ? <X className="h-8 w-8" aria-hidden="true" /> : <Check className="h-8 w-8" aria-hidden="true" />}
              </span>
              <h1 className="mt-5 text-3xl font-bold">{cancelled ? 'Commande annulée' : 'Merci pour votre commande !'}</h1>
              <p className="mt-2 text-gray-500">
                {cancelled
                  ? 'Le paiement n’a pas abouti. Votre panier est conservé, vous pouvez réessayer.'
                  : 'Nous la préparons. Vous pouvez suivre son avancement depuis votre compte.'}
              </p>
              <p className="mt-3 text-sm text-gray-500">
                Commande n° <span className="font-semibold text-gray-900">{shortOrderId(order.id)}</span>
              </p>
            </div>

            <section aria-label="Récapitulatif" className="mt-10 rounded-3xl bg-white p-6 ring-1 ring-gray-900/5 sm:p-8">
              <ul className="divide-y divide-gray-100">
                {order.order_items?.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <span className="text-gray-900">
                      <span className="font-semibold">{item.quantity} ×</span> {item.product_name}
                    </span>
                    <span className="font-medium text-gray-900">{formatPrice(Number(item.total))}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex justify-between border-t border-gray-100 pt-4">
                <span className="font-semibold">Total</span>
                <span className="text-xl font-bold">{formatPrice(Number(order.total))}</span>
              </div>

              <dl className="mt-6 grid gap-4 rounded-2xl bg-gray-50 p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-gray-500">Statut</dt>
                  <dd className="mt-1">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${orderStatus(order.status).className}`}>
                      {orderStatus(order.status).label}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500">Paiement</dt>
                  <dd className="mt-1 flex flex-wrap items-center gap-2 font-medium text-gray-900">
                    {paymentMethodLabel(order.payment_method)}
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${paymentStatus(order.payment_status).className}`}>
                      {paymentStatus(order.payment_status).label}
                    </span>
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-gray-500">{order.delivery_address ? 'Livraison' : 'Retrait'}</dt>
                  <dd className="mt-1 font-medium text-gray-900">
                    {order.delivery_address || 'En boutique, Cité Serigne Saliou, Guédiawaye'}
                  </dd>
                </div>
              </dl>
            </section>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to={cancelled ? '/cart' : `/order/${order.id}`}
                className="flex h-12 flex-1 items-center justify-center rounded-full bg-gray-900 text-sm font-semibold text-white hover:bg-gray-800"
              >
                {cancelled ? 'Retour au panier' : 'Suivre ma commande'}
              </Link>
              <Link
                to="/catalog"
                className="flex h-12 flex-1 items-center justify-center rounded-full bg-white text-sm font-semibold text-gray-900 ring-1 ring-gray-900/15 hover:ring-gray-900/40"
              >
                Continuer mes courses
              </Link>
            </div>
          </>
        )}
      </main>

      <Footer />
    </>
  );
}
