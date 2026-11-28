import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CreditCard, Headphones, MapPin, Printer, Store } from 'lucide-react';
import { formatPrice, sizedImage } from '../../lib/product';
import { orderStatus, paymentMethodLabel, paymentStatus, shortOrderId } from '../../lib/order';
import { useAuthStore as useAuth } from 'store/useAuthStore';
import CommonNavbar from 'components/CommonNavbar';
import Footer from 'pages/home/components/Footer';
import { apiRequest, isAuthError } from '../../lib/apiClient';

interface OrderItem {
  id: string;
  product_id: number;
  product_name: string;
  quantity: number;
  price: number | string;
  total: number | string;
  variant_color?: string | null;
  variant_size?: string | null;
  variant_weight?: string | null;
  selected_color?: string | null;
  selected_size?: string | null;
  selected_weight?: string | null;
  product: {
    id: number;
    name: string;
    image: string;
    unit: string;
  };
}

interface Order {
  id: string;
  status: string;
  payment_method: string;
  payment_status: string;
  total: number | string;
  delivery_fee: number | string;
  delivery_latitude?: number;
  delivery_longitude?: number;
  delivery_address?: string;
  delivery_notes?: string;
  created_at: string;
  updated_at: string;
  user: {
    id: string;
    full_name: string;
    phone: string;
    email: string;
  };
  order_items: OrderItem[];
}

export default function OrderDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  // Détecter si on est en mode admin
  const isAdminMode = window.location.pathname.startsWith('/admin');

  useEffect(() => {
    // En mode admin, ne pas exiger l'authentification utilisateur (déjà auth via AdminLayout)
    if (!isAdminMode && !user) {
      navigate('/login');
      return;
    }
    loadOrderDetails();
  }, [user, id, navigate, isAdminMode]);

  const loadOrderDetails = async () => {
    if (!id) return;

    setLoading(true);
    try {
      const data = await apiRequest<{ data: any }>(`/orders/${id}`);
      setOrder(data.data);
    } catch (error) {
      if (isAuthError(error) && !isAdminMode) {
        navigate('/login');
        return;
      }
      console.error('Erreur chargement commande:', error);
    } finally {
      setLoading(false);
    }
  };

  const backTo = isAdminMode ? '/admin/inbox' : '/account';
  const backLabel = isAdminMode ? 'Boîte de réception' : 'Mon compte';
  const shell = (content: React.ReactNode) => (
    <>
      {!isAdminMode && <CommonNavbar />}
      <main id="contenu" className={isAdminMode ? 'mx-auto max-w-4xl' : 'site-container max-w-4xl pt-6 sm:pt-10'}>
        {content}
      </main>
      {!isAdminMode && <Footer />}
    </>
  );

  if (loading) {
    return shell(
      <div className="space-y-4" aria-busy="true">
        <div className="h-8 w-1/3 animate-pulse rounded bg-gray-100" />
        <div className="h-72 animate-pulse rounded-3xl bg-gray-100" />
      </div>
    );
  }

  if (!order) {
    return shell(
      <div className="py-16 text-center">
        <h1 className="text-2xl font-bold">Commande introuvable</h1>
        <Link to={backTo} className="mt-6 inline-flex h-11 items-center rounded-full bg-gray-900 px-5 text-sm font-semibold text-white hover:bg-gray-800">
          Retour : {backLabel}
        </Link>
      </div>
    );
  }

  const status = orderStatus(order.status);
  const payment = paymentStatus(order.payment_status);
  const deliveryFee = Number(order.delivery_fee) || 0;
  const total = Number(order.total);

  return shell(
    <>
      <Link to={backTo} className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 print:hidden">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {backLabel}
      </Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Commande n° {shortOrderId(order.id)}</h1>
          <p className="mt-1 text-sm text-gray-500">
            Passée le {new Date(order.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${status.className}`}>{status.label}</span>
      </div>

      <section aria-label="Articles" className="mt-8 rounded-3xl bg-white p-6 ring-1 ring-gray-900/5 sm:p-8">
        <ul className="divide-y divide-gray-100">
          {order.order_items.map((item) => {
            const options = [item.variant_color || item.selected_color, item.variant_size || item.selected_size, item.variant_weight || item.selected_weight].filter(Boolean);
            return (
              <li key={item.id} className="flex items-center gap-4 py-4 first:pt-0">
                {item.product?.image ? (
                  <img src={sizedImage(item.product.image, 160)} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                ) : (
                  <span className="h-16 w-16 shrink-0 rounded-xl bg-gray-100" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-gray-900">{item.product_name}</p>
                  <p className="mt-0.5 text-sm text-gray-500">
                    {item.quantity} × {formatPrice(Number(item.price))}
                    {item.product?.unit ? ` / ${item.product.unit}` : ''}
                    {options.length > 0 && ` · ${options.join(', ')}`}
                  </p>
                </div>
                <p className="shrink-0 font-semibold text-gray-900">{formatPrice(Number(item.total))}</p>
              </li>
            );
          })}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-gray-100 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-600">Sous-total</dt>
            <dd className="font-medium text-gray-900">{formatPrice(total - deliveryFee)}</dd>
          </div>
          {deliveryFee > 0 && (
            <div className="flex justify-between">
              <dt className="text-gray-600">Livraison</dt>
              <dd className="font-medium text-gray-900">{formatPrice(deliveryFee)}</dd>
            </div>
          )}
          <div className="flex justify-between pt-2 text-base">
            <dt className="font-semibold text-gray-900">Total</dt>
            <dd className="text-xl font-bold text-gray-900">{formatPrice(total)}</dd>
          </div>
        </dl>
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section aria-labelledby="delivery-title" className="rounded-3xl bg-white p-6 ring-1 ring-gray-900/5">
          <h2 id="delivery-title" className="flex items-center gap-2 font-bold">
            {order.delivery_address ? <MapPin className="h-5 w-5 text-gray-400" aria-hidden="true" /> : <Store className="h-5 w-5 text-gray-400" aria-hidden="true" />}
            {order.delivery_address ? 'Livraison' : 'Retrait en boutique'}
          </h2>
          <div className="mt-4 space-y-1 text-sm text-gray-700">
            <p className="font-medium text-gray-900">{order.user?.full_name}</p>
            <p>{order.delivery_address || 'Cité Serigne Saliou, villa n° 47, Guédiawaye'}</p>
            {order.user?.phone && <p>{order.user.phone}</p>}
            {order.delivery_latitude && order.delivery_longitude && (
              <p className="text-xs text-gray-500">
                GPS : {order.delivery_latitude.toFixed(6)}, {order.delivery_longitude.toFixed(6)}
              </p>
            )}
            {order.delivery_notes && <p className="mt-3 rounded-xl bg-gray-50 p-3 text-gray-600">« {order.delivery_notes} »</p>}
          </div>
        </section>

        <section aria-labelledby="payment-title" className="rounded-3xl bg-white p-6 ring-1 ring-gray-900/5">
          <h2 id="payment-title" className="flex items-center gap-2 font-bold">
            <CreditCard className="h-5 w-5 text-gray-400" aria-hidden="true" />
            Paiement
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">Moyen</dt>
              <dd className="font-medium text-gray-900">{paymentMethodLabel(order.payment_method)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">Statut</dt>
              <dd>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${payment.className}`}>{payment.label}</span>
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-gray-500">Montant</dt>
              <dd className="font-medium text-gray-900">{formatPrice(total)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <div className="mt-8 flex flex-wrap gap-3 print:hidden">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-gray-900 ring-1 ring-gray-900/15 hover:ring-gray-900/40"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Imprimer
        </button>
        {!isAdminMode && (
          <Link
            to="/contact"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-gray-900 ring-1 ring-gray-900/15 hover:ring-gray-900/40"
          >
            <Headphones className="h-4 w-4" aria-hidden="true" />
            Une question sur cette commande ?
          </Link>
        )}
      </div>
    </>
  );
}
