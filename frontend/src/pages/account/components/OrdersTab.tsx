import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../../../lib/apiClient';
import { getOrderStatus } from './orderStatus';
import { EmptyState, TabSpinner } from './TabStates';

interface AccountOrder {
  id: string;
  status: string;
  total: number | string;
  created_at: string;
  order_items?: unknown[];
}

export default function OrdersTab() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ data?: AccountOrder[] }>('/orders/my-orders')
      .then((res) => setOrders(res.data || []))
      .catch((error) => console.error('Erreur chargement commandes:', error))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Mes Commandes</h2>

      {loading ? (
        <TabSpinner />
      ) : orders.length === 0 ? (
        <EmptyState
          icon="ri-shopping-bag-line"
          title="Aucune commande trouvée"
          message="Vous n'avez pas encore passé de commande"
          actionLabel="Commencer mes achats"
          actionPath="/catalog"
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const status = getOrderStatus(order.status);
            return (
              <div key={order.id} className="border border-gray-200 rounded-lg p-5 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-base font-semibold text-gray-800">{order.id}</h3>
                    <p className="text-sm text-gray-500">
                      {new Date(order.created_at).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <span className={`px-4 py-2 rounded-full text-sm font-medium ${status.className}`}>
                    {status.label}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-6 text-sm text-gray-600">
                    <span><strong>{order.order_items?.length || 0}</strong> articles</span>
                    <span className="text-lg font-bold text-brand">
                      {Number(order.total).toLocaleString('fr-FR')} CFA
                    </span>
                  </div>
                  <button
                    onClick={() => navigate(`/order-details/${order.id}`)}
                    className="px-4 py-2 text-brand border border-brand rounded-lg hover:bg-brand-soft transition-colors cursor-pointer whitespace-nowrap text-sm font-medium"
                  >
                    Voir les détails
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
