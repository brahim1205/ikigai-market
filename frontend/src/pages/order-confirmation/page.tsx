import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';
import { apiRequest, ApiError } from '../../lib/apiClient';
import { ApiResponse } from '../../services/authService';
import SEOHead from '../../components/SEOHead';
import CommonNavbar from '../../components/CommonNavbar';
import Footer from '../home/components/Footer';
import { API_CONFIG } from '../../lib/apiConfig';

// API Base URL
const API_BASE = API_CONFIG.BASE_URL;

interface Order {
  id: string;
  total: number;
  status: string;
  payment_method: string;
  payment_status: string;
  delivery_address?: string;
  created_at: string;
  order_items: Array<{
    id: string;
    product_name: string;
    quantity: number;
    price: number;
    total: number;
  }>;
}

const PAYMENT_STATUS: Record<string, { label: string; className: string }> = {
  pending: { label: 'En attente', className: 'bg-yellow-100 text-yellow-800' },
  processing: { label: 'Paiement en cours', className: 'bg-blue-100 text-blue-800' },
  completed: { label: 'Payé', className: 'bg-green-100 text-green-800' },
  failed: { label: 'Échoué', className: 'bg-red-100 text-red-800' },
  cancelled: { label: 'Annulé', className: 'bg-gray-100 text-gray-800' },
  refunded: { label: 'Remboursé', className: 'bg-purple-100 text-purple-800' },
};
const DEFAULT_PAYMENT_STATUS = { className: 'bg-gray-100 text-gray-800' };

export default function OrderConfirmationPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { clearCart, getTotalItems } = useCartStore();
  
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCancelled, setIsCancelled] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (orderId) {
      fetchOrder();
    }
  }, [orderId, user]);

  const fetchOrder = async () => {
    if (!orderId) return;

    try {
      setLoading(true);
      const response = await apiRequest<ApiResponse<{ order: Order }>>(`/orders/${orderId}`, {
        method: 'GET',
      });
      
      if (response.success && response.data) {
        const orderData = (response.data as any).order || response.data;
        setOrder(orderData as Order);
        // Check if order is cancelled
        if (orderData.status === 'cancelled') {
          setIsCancelled(true);
        }
        // Clear the cart only if order is not cancelled
        if (orderData.status !== 'cancelled') {
          clearCart();
        }
      } else {
        setError((response as any).error?.message || 'Commande non trouvée');
      }
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement de la commande');
    } finally {
      setLoading(false);
    }
  };

  const getPaymentMethodLabel = (method: string) => {
    const labels: Record<string, string> = {
      orange_money: 'Orange Money',
      wave: 'Wave',
      cash_on_delivery: 'Paiement à la livraison',
    };
    return labels[method] || method;
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      processing: 'bg-blue-100 text-blue-800',
      shipped: 'bg-purple-100 text-purple-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      pending: 'En attente',
      processing: 'En cours de traitement',
      shipped: 'Expédiée',
      delivered: 'Livrée',
      cancelled: 'Annulée',
    };
    return labels[status] || status;
  };

  if (loading) {
    return (
      <>
        <SEOHead
          title="Confirmation de commande - IKIGAÏ Market"
          description="Chargement de votre confirmation de commande..."
        />
        <div className="min-h-screen bg-gray-50">
          <CommonNavbar cartItemsCount={getTotalItems()} />
          <div className="pt-40 pb-16 max-w-3xl mx-auto px-4">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-1/2 mb-8"></div>
              <div className="bg-white rounded-xl shadow-md p-6">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3"></div>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <SEOHead
          title="Erreur - IKIGAÏ Market"
          description="Une erreur s'est produite"
        />
        <div className="min-h-screen bg-gray-50">
          <CommonNavbar cartItemsCount={getTotalItems()} />
          <div className="pt-40 pb-16 max-w-3xl mx-auto px-4">
            <div className="bg-white rounded-xl shadow-md p-8 text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-error-warning-line text-3xl text-red-500"></i>
              </div>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">Erreur</h1>
              <p className="text-gray-600 mb-6">{error}</p>
              <button
                onClick={() => navigate('/')}
                className="px-6 py-3 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors font-medium"
              >
                Retour à l'accueil
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEOHead
        title={`Commande ${order?.id} confirmée - IKIGAÏ Market`}
        description="Votre commande a été confirmée avec succès"
      />
      
      <div className="min-h-screen bg-gray-50">
        <CommonNavbar cartItemsCount={0} />

        <main className="pt-20 pb-10">
          <div className="max-w-3xl mx-auto px-4">
            {/* Success Message or Cancelled Message */}
            <div className="bg-white rounded-xl shadow-md p-8 mb-6">
              <div className="text-center">
                {isCancelled ? (
                  <>
                    <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <i className="ri-close-line text-4xl text-red-500"></i>
                    </div>
                    <h1 className="text-2xl font-bold text-gray-800 mb-2">
                      Commande annulée
                    </h1>
                    <p className="text-gray-600 mb-2">
                      Votre commande a été annulée.
                    </p>
                    <p className="text-sm text-gray-500">
                      Numéro de commande : <span className="font-mono font-semibold">{order?.id}</span>
                    </p>
                  </>
                ) : (
                  <>
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <i className="ri-check-line text-4xl text-green-500"></i>
                    </div>
                    <h1 className="text-2xl font-bold text-gray-800 mb-2">
                      Merci pour votre commande !
                    </h1>
                    <p className="text-gray-600 mb-2">
                      Votre commande a été passée avec succès.
                    </p>
                    <p className="text-sm text-gray-500">
                      Numéro de commande : <span className="font-mono font-semibold">{order?.id}</span>
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Order Details */}
            <div className="bg-white rounded-xl shadow-md p-6 mb-6">
              <h2 className="text-lg font-bold text-gray-800 mb-4">Détails de la commande</h2>
              
              <div className="space-y-4">
                <div className="flex justify-between items-center py-3 border-b border-gray-100">
                  <span className="text-gray-600">Statut</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order?.status || '')}`}>
                    {getStatusLabel(order?.status || '')}
                  </span>
                </div>
                
                <div className="flex justify-between items-center py-3 border-b border-gray-100">
                  <span className="text-gray-600">Méthode de paiement</span>
                  <span className="font-medium">{getPaymentMethodLabel(order?.payment_method || '')}</span>
                </div>
                
                <div className="flex justify-between items-center py-3 border-b border-gray-100">
                  <span className="text-gray-600">Statut du paiement</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    (PAYMENT_STATUS[order?.payment_status ?? ''] ?? DEFAULT_PAYMENT_STATUS).className
                  }`}>
                    {(PAYMENT_STATUS[order?.payment_status ?? ''] ?? { label: order?.payment_status }).label}
                  </span>
                </div>
                
                {order?.delivery_address && (
                  <div className="flex justify-between items-center py-3 border-b border-gray-100">
                    <span className="text-gray-600">Adresse de livraison</span>
                    <span className="font-medium text-right max-w-xs">{order.delivery_address}</span>
                  </div>
                )}
                
                <div className="flex justify-between items-center py-3">
                  <span className="text-gray-600">Date de commande</span>
                  <span className="font-medium">
                    {order?.created_at ? new Date(order.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    }) : '-'}
                  </span>
                </div>
              </div>
            </div>

            {/* Order Items */}
            <div className="bg-white rounded-xl shadow-md p-6 mb-6">
              <h2 className="text-lg font-bold text-gray-800 mb-4">Articles commandés</h2>
              
              <div className="divide-y divide-gray-100">
                {order?.order_items?.map((item) => (
                  <div key={item.id} className="py-4 flex justify-between items-center">
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-800">{item.product_name}</h3>
                      <p className="text-sm text-gray-500">
                        {item.quantity} x {item.price.toLocaleString()} CFA
                      </p>
                    </div>
                    <span className="font-semibold text-gray-800">
                      {item.total.toLocaleString()} CFA
                    </span>
                  </div>
                ))}
              </div>
              
              <div className="border-t border-gray-200 mt-4 pt-4">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-gray-800">Total</span>
                  <span className="text-xl font-bold text-brand">
                    {order?.total.toLocaleString()} CFA
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => navigate('/account')}
                className="flex-1 px-6 py-3 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors font-medium text-center"
              >
                <i className="ri-shopping-bag-line mr-2"></i>
                Mes commandes
              </button>
              <button
                onClick={() => navigate('/')}
                className="flex-1 px-6 py-3 bg-gray-100 text-gray-800 rounded-lg hover:bg-gray-200 transition-colors font-medium text-center"
              >
                <i className="ri-home-line mr-2"></i>
                Retour à l'accueil
              </button>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}
