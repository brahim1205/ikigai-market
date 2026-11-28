
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore as useAuth } from 'store/useAuthStore';
import Navbar from 'pages/home/components/Navbar';
import Footer from 'pages/home/components/Footer';

interface OrderItem {
  id: string;
  product_id: number;
  product_name: string;
  quantity: number;
  price: number;
  total: number;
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
  total: number;
  delivery_fee: number;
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

  // Fonction pour gérer le menu (vide pour cette page)
  const handleMenuClick = () => {
    // Ne rien faire pour cette page
  };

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
      // En mode admin, utiliser le token du store
      let token = useAuth.getState().accessToken;
      if (!token) {
        token = localStorage.getItem('token');
      }
      
      if (!token && !isAdminMode) {
        navigate('/login');
        return;
      }

      const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://api.ikigaimarketsn.com/api/v1';
      const response = await fetch(`${API_BASE}/orders/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        if (response.status === 401 && !isAdminMode) {
          navigate('/login');
          return;
        }
        throw new Error('Erreur lors du chargement de la commande');
      }

      const data = await response.json();
      setOrder(data.data);
    } catch (error) {
      // Error silently ignored;
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'shipped':
        return 'bg-blue-100 text-blue-800';
      case 'processing':
        return 'bg-yellow-100 text-yellow-800';
      case 'pending':
        return 'bg-orange-100 text-orange-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'En attente';
      case 'processing': return 'En préparation';
      case 'shipped': return 'Expédiée';
      case 'delivered': return 'Livrée';
      case 'cancelled': return 'Annulée';
      default: return status;
    }
  };

  const getPaymentStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'En attente';
      case 'processing': return 'En cours';
      case 'completed': return 'Payé';
      case 'failed': return 'Échec';
      case 'cancelled': return 'Annulé';
      case 'refunded': return 'Remboursé';
      default: return status;
    }
  };

  const getPaymentMethodLabel = (method: string) => {
    switch (method) {
      case 'orange_money':
        return 'Orange Money';
      case 'wave':
        return 'Wave';
      case 'cash_on_delivery':
        return 'Paiement à la livraison';
      case 'bank_transfer':
        return 'Virement bancaire';
      default:
        return method;
    }
  };

  if (loading) {
    return (
      <>
        {!isAdminMode && <Navbar onMenuClick={handleMenuClick} cartItemsCount={0} />}
        <div className="min-h-screen bg-white pt-16 sm:pt-20 pb-16">
          <div className="max-w-4xl mx-auto px-4">
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FE7C04]"></div>
            </div>
          </div>
        </div>
        {!isAdminMode && <Footer />}
      </>
    );
  }

  if (!order) {
    return (
      <>
        {!isAdminMode && <Navbar onMenuClick={handleMenuClick} cartItemsCount={0} />}
        <div className="min-h-screen bg-white pt-16 sm:pt-20 pb-16">
          <div className="max-w-4xl mx-auto px-4">
            <div className="text-center py-20">
              <p className="text-gray-600">Commande introuvable</p>
              <button
                onClick={() => navigate(isAdminMode ? '/admin/inbox' : '/account')}
                className="mt-4 px-6 py-2 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors cursor-pointer whitespace-nowrap"
              >
                Retour {isAdminMode ? 'à la boîte de réception' : 'au compte'}
              </button>
            </div>
          </div>
        </div>
        {!isAdminMode && <Footer />}
      </>
    );
  }

  return (
    <>
      {!isAdminMode && <Navbar onMenuClick={handleMenuClick} cartItemsCount={0} />}
      <div className="min-h-screen bg-white pt-16 sm:pt-20 pb-16">
        <div className="max-w-4xl mx-auto px-4">
          {/* En-tête */}
          <div className="mb-8">
            <button
              onClick={() => navigate(isAdminMode ? '/admin/inbox' : '/account')}
              className="flex items-center text-gray-600 hover:text-[#FE7C04] transition-colors mb-4 cursor-pointer"
            >
              <i className="ri-arrow-left-line mr-2"></i>
              Retour {isAdminMode ? 'à la boîte de réception' : 'au compte'}
            </button>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">Commande #{order.id}</h1>
                <p className="text-sm text-gray-600">Passée le {new Date(order.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              </div>
              <span className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                {getStatusLabel(order.status)}
              </span>
            </div>
          </div>

          {/* Produits */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Produits commandés</h2>
            <div className="space-y-4">
              {order.order_items.map((item) => (
                <div key={item.id} className="flex items-center gap-4 pb-4 border-b border-gray-100 last:border-0 last:pb-0">
                  <div className="w-20 h-20 flex-shrink-0">
                    <img
                      src={item.product.image || '/placeholder-product.png'}
                      alt={item.product_name}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  </div>
                  <div className="flex-1">
                    {(() => {
                      const color = item.variant_color || item.selected_color;
                      const size = item.variant_size || item.selected_size;
                      const weight = item.variant_weight || item.selected_weight;

                      return (
                        <>
                    <h3 className="font-medium text-gray-900">{item.product_name}</h3>
                    <p className="text-sm text-gray-600 mt-1">Quantité: {item.quantity} {item.product.unit}</p>
                    {/* Afficher les options de variante sélectionnées */}
                    {(color || size || weight) && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {color && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                            <span className="w-2 h-2 rounded-full bg-orange-500 mr-1"></span>
                            {color}
                          </span>
                        )}
                        {size && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            Taille: {size}
                          </span>
                        )}
                        {weight && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            {weight}
                          </span>
                        )}
                      </div>
                    )}
                        </>
                      );
                    })()}
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">{item.total.toLocaleString()} CFA</p>
                    <p className="text-sm text-gray-600">{item.price.toLocaleString()} CFA / {item.product.unit}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 pt-4 border-t border-gray-200 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Sous-total</span>
                <span className="font-medium text-gray-900">{(order.total - order.delivery_fee).toLocaleString()} CFA</span>
              </div>
              {order.delivery_fee > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Frais de livraison</span>
                  <span className="font-medium text-gray-900">{order.delivery_fee.toLocaleString()} CFA</span>
                </div>
              )}
              <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                <span className="text-lg font-semibold text-gray-900">Total</span>
                <span className="text-2xl font-bold text-[#FE7C04]">{order.total.toLocaleString()} CFA</span>
              </div>
            </div>
          </div>

          {/* Informations de livraison */}
          <div className="grid md:grid-cols-2 gap-6">
            {order.delivery_address ? (
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <div className="w-8 h-8 flex items-center justify-center mr-2">
                    <i className="ri-map-pin-line text-[#FE7C04] text-xl"></i>
                  </div>
                  Adresse de livraison
                </h2>
                <div className="space-y-2 text-sm text-gray-700">
                  <p className="font-medium">{order.user.full_name}</p>
                  {order.delivery_address && <p>{order.delivery_address}</p>}
                  {order.delivery_latitude && order.delivery_longitude && (
                    <p className="flex items-center mt-2">
                      <div className="w-4 h-4 flex items-center justify-center mr-2">
                        <i className="ri-map-pin-line text-[#FE7C04]"></i>
                      </div>
                      {order.delivery_latitude.toFixed(6)}, {order.delivery_longitude.toFixed(6)}
                    </p>
                  )}
                  {order.delivery_notes && (
                    <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                      <p className="text-xs text-gray-600 font-medium mb-1">Notes de livraison:</p>
                      <p className="text-xs text-gray-700">{order.delivery_notes}</p>
                    </div>
                  )}
                  <p className="flex items-center mt-3">
                    <div className="w-4 h-4 flex items-center justify-center mr-2">
                      <i className="ri-phone-line text-gray-600"></i>
                    </div>
                    {order.user.phone}
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <div className="w-8 h-8 flex items-center justify-center mr-2">
                    <i className="ri-store-line text-[#FE7C04] text-xl"></i>
                  </div>
                  Retrait en magasin
                </h2>
                <div className="space-y-2 text-sm text-gray-700">
                  <p className="font-medium">{order.user.full_name}</p>
                  <p className="flex items-center mt-3">
                    <div className="w-4 h-4 flex items-center justify-center mr-2">
                      <i className="ri-phone-line text-gray-600"></i>
                    </div>
                    {order.user.phone}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Paiement */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <div className="w-8 h-8 flex items-center justify-center mr-2">
                <i className="ri-bank-card-line text-[#FE7C04] text-xl"></i>
              </div>
              Paiement
            </h2>
            <div className="space-y-2 text-sm text-gray-700">
              <p><span className="font-medium">Méthode:</span> {getPaymentMethodLabel(order.payment_method)}</p>
              <p><span className="font-medium">Statut:</span> {getPaymentStatusLabel(order.payment_status)}</p>
              <p><span className="font-medium">Montant:</span> {order.total.toLocaleString()} CFA</p>
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className={`flex items-center ${order.payment_status === 'completed' ? 'text-green-600' : order.payment_status === 'pending' ? 'text-yellow-600' : 'text-red-600'}`}>
                  <div className="w-5 h-5 flex items-center justify-center mr-2">
                    <i className={`ri-${order.payment_status === 'completed' ? 'checkbox-circle-fill' : order.payment_status === 'pending' ? 'time-line' : 'error-warning-line'}`}></i>
                  </div>
                  {order.payment_status === 'completed' ? 'Paiement confirmé' :
                   order.payment_status === 'pending' ? 'Paiement en attente' :
                   order.payment_status === 'processing' ? 'Paiement en cours' :
                   'Paiement échoué'}
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-8 flex flex-wrap gap-4">
            <button
              onClick={() => window.print()}
              className="flex-1 md:flex-none px-6 py-3 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer whitespace-nowrap font-medium"
            >
              <div className="w-5 h-5 flex items-center justify-center inline-block mr-2">
                <i className="ri-printer-line"></i>
              </div>
              Imprimer
            </button>
            <button
              onClick={() => navigate('/contact')}
              className="flex-1 md:flex-none px-6 py-3 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer whitespace-nowrap font-medium"
            >
              <div className="w-5 h-5 flex items-center justify-center inline-block mr-2">
                <i className="ri-customer-service-line"></i>
              </div>
              Contacter le support
            </button>
          </div>
        </div>
      </div>
      {!isAdminMode && <Footer />}
    </>
  );
}
