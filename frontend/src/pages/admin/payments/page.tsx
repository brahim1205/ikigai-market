import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore as useAuth } from 'store/useAuthStore';
import { usePopup } from '@/hooks/usePopup';
import { AdminTable } from 'components/admin';

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || 'https://api.ikigaimarketsn.com/api/v1';

interface Payment {
  id: string;
  order_id: string;
  amount: number;
  method: string;
  status: string;
  customer_name: string;
  created_at: string;
  transaction_id: string | null;
}

export default function AdminPaymentsPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { showError } = usePopup();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Tous');

  const statusOptions = ['Tous', 'Réussi', 'En attente', 'Échec', 'Remboursé'];
  const paymentStatusFromApi: Record<string, string> = {
    pending: 'En attente',
    processing: 'En attente',
    completed: 'Réussi',
    failed: 'Échec',
    cancelled: 'Échec',
    refunded: 'Remboursé',
  };
  const paymentMethodFromApi: Record<string, string> = {
    orange_money: 'Orange Money',
    wave: 'Wave',
    cash_on_delivery: 'Espèces',
  };

  useEffect(() => {
    const checkAdmin = async () => {
      if (!user) {
        navigate('/login');
        return;
      }

      try {
        // Vérification frontend uniquement - utiliser le rôle du user depuis le store
        if (user.role !== 'admin') {
          showError('Accès refusé', 'Vous n\'êtes pas administrateur');
          navigate('/');
          return;
        }

        setIsAdmin(true);
        setLoading(false);
      } catch (err) {
        // Error silently ignored;
        navigate('/');
      }
    };

    if (!authLoading) {
      checkAdmin();
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (isAdmin) {
      loadPayments();
    }
  }, [isAdmin]);

  const loadPayments = async () => {
    try {
      const token = useAuth.getState().accessToken;
      if (!token) return;

      const response = await fetch(`${API_BASE}/orders?page=1&limit=100`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (!response.ok) {
        throw new Error('Erreur lors du chargement des paiements');
      }

      const payload = await response.json();
      const orders = Array.isArray(payload.data) ? payload.data : [];
      
      // Afficher toutes les commandes (y compris retraits en magasin)
      const paymentRows: Payment[] = orders.map((order: any) => ({
        id: String(order.payment_reference || order.transaction_id || order.id),
        order_id: String(order.id),
        amount: Number(order.total || 0),
        method: paymentMethodFromApi[order.payment_method] || order.payment_method || 'N/A',
        status: paymentStatusFromApi[order.payment_status] || 'En attente',
        customer_name: order.user?.full_name || order.user?.phone || 'Client',
        created_at: order.created_at,
        transaction_id: order.transaction_id || null,
      }));
      setPayments(paymentRows);
    } catch (err) {
      showError('Erreur', "Impossible de charger les paiements");
    }
  };

  const filteredPayments = payments.filter(payment => {
    const matchesSearch =
      payment.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      payment.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      payment.transaction_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      payment.order_id.toString().includes(searchQuery);
    const matchesStatus = statusFilter === 'Tous' || payment.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Réussi': return 'bg-green-100 text-green-800';
      case 'En attente': return 'bg-yellow-100 text-yellow-800';
      case 'Échec': return 'bg-red-100 text-red-800';
      case 'Remboursé': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getMethodIcon = (method: string) => {
    switch (method) {
      case 'Carte bancaire': return 'ri-bank-card-line';
      case 'PayPal': return 'ri-paypal-line';
      case 'Espèces': return 'ri-money-euro-circle-line';
      case 'Virement bancaire': return 'ri-bank-line';
      default: return 'ri-money-dollar-circle-line';
    }
  };

  // Fonction pour valider un paiement en attente
  const validatePayment = async (orderId: string) => {
    try {
      // Essayer d'abord avec le token du store, puis localStorage
      let token = useAuth.getState().accessToken;
      if (!token) {
        token = localStorage.getItem('token');
      }
      
      if (!token) {
        showError('Erreur', 'Vous devez être connecté');
        return;
      }

      const response = await fetch(`${API_BASE}/orders/${orderId}/payment-status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ payment_status: 'completed' })
      });
      
      if (response.ok) {
        // Recharger les paiements
        loadPayments();
      } else if (response.status === 401) {
        showError('Erreur', 'Session expirée. Veuillez vous reconnecter.');
      } else {
        showError('Erreur', 'Impossible de valider le paiement');
      }
    } catch (err) {
      console.error('Erreur validation paiement:', err);
      showError('Erreur', 'Impossible de valider le paiement');
    }
  };


  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center">
        <div className="text-center">
          <i className="ri-loader-4-line text-4xl text-[#FE7C04] animate-spin"></i>
          <p className="mt-4 text-gray-600 text-sm">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="space-y-8">
      {/* Section de bienvenue */}
      <div className="bg-gradient-to-r from-[#FE7C04] to-[#E56D03] rounded-xl p-8 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Paiements 💳</h1>
            <p className="text-orange-100 text-lg">Gérez les transactions et méthodes de paiement</p>
          </div>
          <div className="hidden md:block">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
              <i className="ri-money-dollar-circle-line text-4xl text-white"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Métriques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total paiements</p>
              <p className="text-2xl font-bold text-gray-900">{payments.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="ri-money-dollar-circle-line text-2xl text-blue-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Réussis</p>
              <p className="text-2xl font-bold text-gray-900">
                {payments.filter(p => p.status === 'Réussi').length}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <i className="ri-check-line text-2xl text-green-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">En attente</p>
              <p className="text-2xl font-bold text-gray-900">
                {payments.filter(p => p.status === 'En attente').length}
              </p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <i className="ri-time-line text-2xl text-yellow-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total encaissé</p>
              <p className="text-2xl font-bold text-gray-900">
                {payments.filter(p => p.status === 'Réussi').reduce((sum, p) => sum + p.amount, 0).toFixed(0)} FCFA
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <i className="ri-wallet-line text-2xl text-purple-600"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Filtres et recherche */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          <div className="relative flex-1">
            <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
            <input
              type="text"
              placeholder="Rechercher par ID, client ou transaction..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent cursor-pointer">
            {statusOptions.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table des paiements */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {filteredPayments.length === 0 ? (
          <div className="p-12 text-center">
            <i className="ri-money-dollar-circle-line text-6xl text-gray-300 mb-4"></i>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Aucun paiement</h3>
            <p className="text-gray-600">Les paiements de vos clients apparaîtront ici.</p>
          </div>
        ) : (
          <AdminTable
            columns={[
              { key: 'id', header: 'ID Paiement' },
              { key: 'created_at', header: 'Date' },
              { key: 'customer_name', header: 'Client' },
              {
                key: 'method',
                header: 'Méthode',
                render: (value: string) => (
                  <div className="flex items-center gap-2">
                    <i className={`${getMethodIcon(value)} text-gray-600`}></i>
                    <span className="text-sm">{value}</span>
                  </div>
                )
              },
              { key: 'amount', header: 'Montant' },
              {
                key: 'status',
                header: 'Statut',
                render: (value: string) => (
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(value)}`}>
                    {value}
                  </span>
                )
              },
              {
                key: 'actions',
                header: 'Actions',
                render: (_: any, row: any) => {
                  // Le statut est directement dans la row
                  if (row.status === 'En attente') {
                    return (
                      <button
                        onClick={() => validatePayment(row.order_id)}
                        className="px-3 py-1 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700 transition-colors flex items-center gap-1"
                      >
                        <i className="ri-check-line"></i>
                        Valider
                      </button>
                    );
                  }
                  return null;
                }
              }
            ]}
            data={filteredPayments.map(payment => ({
              id: payment.id,
              order_id: payment.order_id,
              created_at: new Date(payment.created_at).toLocaleDateString('fr-FR'),
              customer_name: payment.customer_name,
              method: payment.method,
              amount: `${Number(payment.amount).toFixed(0)} FCFA`,
              status: payment.status
            }))}
          />
        )}
      </div>

      {/* Configuration des méthodes de paiement */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-bold text-gray-800 mb-4">Méthodes de paiement</h3>
        <p className="text-sm text-gray-600 mb-6">Configurez les méthodes de paiement acceptées sur votre boutique</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-[#FE7C04] transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <i className="ri-bank-card-line text-2xl text-purple-600"></i>
              </div>
              <div>
                <h4 className="font-semibold text-gray-800">Carte bancaire</h4>
                <p className="text-sm text-gray-600">Stripe, Visa, Mastercard</p>
              </div>
            </div>
            <div className="w-12 h-6 bg-green-500 rounded-full flex items-center">
              <div className="w-5 h-5 bg-white rounded-full ml-0.5"></div>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-[#FE7C04] transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <i className="ri-paypal-line text-2xl text-blue-600"></i>
              </div>
              <div>
                <h4 className="font-semibold text-gray-800">PayPal</h4>
                <p className="text-sm text-gray-600">Paiements via PayPal</p>
              </div>
            </div>
            <div className="w-12 h-6 bg-gray-300 rounded-full flex items-center justify-end">
              <div className="w-5 h-5 bg-white rounded-full mr-0.5"></div>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-[#FE7C04] transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <i className="ri-money-euro-circle-line text-2xl text-green-600"></i>
              </div>
              <div>
                <h4 className="font-semibold text-gray-800">Espèces</h4>
                <p className="text-sm text-gray-600">Paiement à la livraison</p>
              </div>
            </div>
            <div className="w-12 h-6 bg-green-500 rounded-full flex items-center">
              <div className="w-5 h-5 bg-white rounded-full ml-0.5"></div>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-[#FE7C04] transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <i className="ri-bank-line text-2xl text-[#FE7C04]"></i>
              </div>
              <div>
                <h4 className="font-semibold text-gray-800">Virement bancaire</h4>
                <p className="text-sm text-gray-600">Transfert bancaire</p>
              </div>
            </div>
            <div className="w-12 h-6 bg-gray-300 rounded-full flex items-center justify-end">
              <div className="w-5 h-5 bg-white rounded-full mr-0.5"></div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200 flex justify-between items-center">
          <div className="text-sm text-gray-600">
            💡 Configurez vos méthodes de paiement dans les paramètres
          </div>
          <button className="px-6 py-3 bg-[#FE7C04] text-white rounded-lg font-semibold hover:bg-[#E56F03] transition-colors cursor-pointer whitespace-nowrap">
            Configurer
          </button>
        </div>
      </div>
    </div>
  );
}
