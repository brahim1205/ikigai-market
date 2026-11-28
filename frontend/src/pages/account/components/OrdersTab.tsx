import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ShoppingBag } from 'lucide-react';
import { apiRequest } from '../../../lib/apiClient';
import { formatPrice } from '../../../lib/product';
import { orderStatus as getOrderStatus, shortOrderId } from '../../../lib/order';
import { EmptyState, TabSpinner } from './TabStates';

interface AccountOrder {
  id: string;
  status: string;
  total: number | string;
  created_at: string;
  order_items?: unknown[];
}

export default function OrdersTab() {
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ data?: AccountOrder[] }>('/orders/my-orders')
      .then((res) => setOrders(res.data || []))
      .catch((error) => console.error('Erreur chargement commandes:', error))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <TabSpinner />;
  if (orders.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Aucune commande pour l’instant"
        message="Vos commandes et leur suivi apparaîtront ici."
        actionLabel="Faire mes courses"
        actionPath="/catalog"
      />
    );
  }

  return (
    <ul className="divide-y divide-gray-100 overflow-hidden rounded-3xl bg-white ring-1 ring-gray-900/5">
      {orders.map((order) => {
        const status = getOrderStatus(order.status);
        const count = order.order_items?.length ?? 0;
        return (
          <li key={order.id}>
            <Link to={`/order/${order.id}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-gray-50 sm:px-6">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-gray-900">Commande n° {shortOrderId(order.id)}</p>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.className}`}>{status.label}</span>
                </div>
                <p className="mt-1 text-sm text-gray-500">
                  {new Date(order.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                  {' · '}
                  {count} article{count > 1 ? 's' : ''}
                </p>
              </div>
              <p className="shrink-0 font-bold text-gray-900">{formatPrice(Number(order.total))}</p>
              <ChevronRight className="h-5 w-5 shrink-0 text-gray-400" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
