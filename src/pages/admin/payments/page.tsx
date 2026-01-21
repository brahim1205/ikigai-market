import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore as useAuth } from 'store/useAuthStore';
import { AdminTable } from 'components/admin';

// Mock data pour les paiements
const mockPayments = [
  {
    id: 'PAY-001',
    order_id: 1001,
    amount: 125.50,
    method: 'Carte bancaire',
    status: 'Réussi',
    customer_name: 'Jean Dupont',
    created_at: '2024-01-15T10:30:00Z',
    transaction_id: 'txn_stripe_123456'
  },
  {
    id: 'PAY-002',
    order_id: 1002,
    amount: 89.90,
    method: 'PayPal',
    status: 'Réussi',
    customer_name: 'Marie Martin',
    created_at: '2024-01-14T15:20:00Z',
    transaction_id: 'txn_paypal_789012'
  },
  {
    id: 'PAY-003',
    order_id: 1003,
    amount: 67.30,
    method: 'Espèces',
    status: 'En attente',
    customer_name: 'Ahmed Diallo',
    created_at: '2024-01-14T12:15:00Z',
    transaction_id: null
  }
];

interface Payment {
  id: string;
  order_id: number;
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
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Tous');

  const statusOptions = ['Tous', 'Réussi', 'En attente', 'Échec', 'Remboursé'];

  useEffect(() => {
    const checkAdmin = async () => {
      if (!user) {
        navigate('/login');
        return;
      }

      try {
        // Vérification frontend uniquement - utiliser le rôle du user depuis le store
        if (user.role !== 'ADMIN') {
          alert('⛔ Accès refusé : Vous n\'êtes pas administrateur');
          navigate('/');
          return;
        }

        setIsAdmin(true);
        setLoading(false);
      } catch (err) {
        console.error('Erreur:', err);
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
      // Utiliser les données mockées
      setPayments(mockPayments);
    } catch (err) {
      console.error('Erreur lors du chargement des paiements:', err);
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
              { key: 'transaction_id', header: 'Transaction' }
            ]}
            data={filteredPayments.map(payment => ({
              id: payment.id,
              created_at: new Date(payment.created_at).toLocaleDateString('fr-FR'),
              customer_name: payment.customer_name,
              method: payment.method,
              amount: `${payment.amount.toFixed(2)} FCFA`,
              status: payment.status,
              transaction_id: payment.transaction_id || '-'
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
