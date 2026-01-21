
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore as useAuth } from 'store/useAuthStore';
import { AdminTable, AdminPagination } from 'components/admin';

// Mock data pour les commandes
const mockOrders = [
  {
    id: 1001,
    user_id: 'user-1',
    total: 125.50,
    status: 'En attente',
    payment_status: 'En attente',
    shipping_address: { city: 'Dakar', country: 'Sénégal' },
    created_at: '2024-01-15T10:30:00Z',
    items: [],
    user_name: 'Jean Dupont',
    user_email: 'jean.dupont@email.com'
  },
  {
    id: 1002,
    user_id: 'user-2',
    total: 89.90,
    status: 'Confirmée',
    payment_status: 'Payé',
    shipping_address: { city: 'Dakar', country: 'Sénégal' },
    created_at: '2024-01-14T15:20:00Z',
    items: [],
    user_name: 'Marie Martin',
    user_email: 'marie.martin@email.com'
  }
];


interface Order {
  id: number;
  user_id: string;
  total: number;
  status: string;
  payment_status: string;
  shipping_address: any;
  created_at: string;
  items: any[];
  user_name?: string;
  user_email?: string;
}

export default function AdminInboxPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Toutes');

  const statusOptions = ['Toutes', 'En attente', 'Confirmée', 'En préparation', 'Expédiée', 'Livrée', 'Annulée'];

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
      loadOrders();
    }
  }, [isAdmin]);

  const loadOrders = async () => {
    try {
      // Utiliser les données mockées
      setOrders(mockOrders);
    } catch (err) {
      console.error('Erreur lors du chargement des commandes:', err);
    }
  };

  const updateOrderStatus = async (orderId: number, newStatus: string) => {
    try {
      // Simuler la mise à jour du statut
      setOrders(prev => prev.map(order =>
        order.id === orderId ? { ...order, status: newStatus } : order
      ));
      alert('✅ Statut mis à jour avec succès !');
    } catch (err: any) {
      console.error('Erreur:', err);
      alert('❌ Erreur : ' + err.message);
    }
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch =
      order.id.toString().includes(searchQuery) ||
      (order.user_name && order.user_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (order.user_email && order.user_email.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'Toutes' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Livrée': return 'bg-green-100 text-green-800';
      case 'Expédiée': return 'bg-blue-100 text-blue-800';
      case 'En préparation': return 'bg-yellow-100 text-yellow-800';
      case 'Confirmée': return 'bg-purple-100 text-purple-800';
      case 'Annulée': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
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
            <h1 className="text-3xl font-bold mb-2">Boîte de réception 📬</h1>
            <p className="text-orange-100 text-lg">Gérez les commandes et communications clients</p>
          </div>
          <div className="hidden md:block">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
              <i className="ri-inbox-line text-4xl text-white"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Métriques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total commandes</p>
              <p className="text-2xl font-bold text-gray-900">{orders.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="ri-shopping-bag-line text-2xl text-blue-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">En attente</p>
              <p className="text-2xl font-bold text-gray-900">
                {orders.filter(o => o.status === 'En attente').length}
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
              <p className="text-sm font-medium text-gray-600">Confirmées</p>
              <p className="text-2xl font-bold text-gray-900">
                {orders.filter(o => o.status === 'Confirmée').length}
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
              <p className="text-sm font-medium text-gray-600">Revenus totaux</p>
              <p className="text-2xl font-bold text-gray-900">
                {orders.reduce((sum, o) => sum + o.total, 0).toFixed(0)} FCFA
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <i className="ri-money-dollar-circle-line text-2xl text-purple-600"></i>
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
              placeholder="Rechercher par numéro, nom ou email..."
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

      {/* Table des commandes */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="p-12 text-center">
            <i className="ri-inbox-line text-6xl text-gray-300 mb-4"></i>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Aucune commande</h3>
            <p className="text-gray-600">Les commandes de vos clients apparaîtront ici.</p>
          </div>
        ) : (
          <AdminTable
            columns={[
              { key: 'id', header: 'N° Commande' },
              { key: 'created_at', header: 'Date' },
              { key: 'user_email', header: 'Client' },
              { key: 'total', header: 'Total' },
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
                key: 'payment_status',
                header: 'Paiement',
                render: (value: string) => (
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    value === 'Payé' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {value}
                  </span>
                )
              },
              {
                key: 'actions',
                header: '',
                render: (_: any, item: any) => (
                  <div className="relative">
                    <button className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded transition-colors cursor-pointer">
                      <i className="ri-more-2-fill text-gray-600"></i>
                    </button>
                    <div className="absolute right-0 -top-2 transform -translate-y-full w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 opacity-0 invisible hover:opacity-100 hover:visible transition-all z-50">
                      <button
                        onClick={() => navigate(`/order/${item.id}`)}
                        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 cursor-pointer whitespace-nowrap">
                        <i className="ri-eye-line text-blue-600"></i>
                        Voir détails
                      </button>
                      {statusOptions.slice(1).map(status => (
                        <button
                          key={status}
                          onClick={() => updateOrderStatus(item.id, status)}
                          className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 cursor-pointer whitespace-nowrap">
                          <i className="ri-refresh-line text-gray-600"></i>
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              }
            ]}
            data={filteredOrders.map(order => ({
              id: order.id,
              created_at: new Date(order.created_at).toLocaleDateString('fr-FR'),
              user_email: order.user_name || 'Client',
              total: `${order.total.toFixed(2)} FCFA`,
              status: order.status,
              payment_status: order.payment_status,
              actions: null
            }))}
            onRowClick={(row) => navigate(`/order/${row.id}`)}
          />
        )}
      </div>
    </div>
  );
}
