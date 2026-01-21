
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminCheck } from 'lib/useAdminCheck';
import { AdminLoadingState, AdminTable } from 'components/admin';

// Mock data pour les clients
const mockCustomers: Customer[] = [
  {
    id: 1,
    email: 'jean.dupont@email.com',
    full_name: 'Jean Dupont',
    phone: '+221 77 123 45 67',
    created_at: '2024-01-15T10:30:00Z',
    last_login: '2024-01-20T14:25:00Z',
    order_count: 5,
    total_spent: 1250.50,
    status: 'active'
  },
  {
    id: 2,
    email: 'marie.martin@email.com',
    full_name: 'Marie Martin',
    phone: '+221 76 987 65 43',
    created_at: '2024-01-12T09:15:00Z',
    last_login: '2024-01-19T16:45:00Z',
    order_count: 3,
    total_spent: 890.75,
    status: 'active'
  },
  {
    id: 3,
    email: 'ahmed.diallo@email.com',
    full_name: 'Ahmed Diallo',
    phone: '+221 70 555 44 33',
    created_at: '2024-01-10T11:20:00Z',
    last_login: null,
    order_count: 1,
    total_spent: 245.00,
    status: 'inactive'
  }
];

interface Customer {
  id: number;
  email: string;
  full_name: string;
  phone: string;
  created_at: string;
  last_login: string | null;
  order_count: number;
  total_spent: number;
  status: 'active' | 'inactive';
}


export default function AdminCustomersPage() {
  const navigate = useNavigate();
  const { isAdmin, loading } = useAdminCheck();
  const [customersLoading, setCustomersLoading] = useState(true);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Tous');

  const statusOptions = ['Tous', 'Actif', 'Inactif'];

  useEffect(() => {
    if (isAdmin) {
      loadCustomers();
    }
  }, [isAdmin]);

  const loadCustomers = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      // Pour l'instant, on utilise des données mockées enrichies
      // TODO: Implémenter une vraie API pour récupérer les utilisateurs avec leurs stats
      const mockCustomersWithStats = await Promise.all(
        mockCustomers.map(async (customer) => {
          // Simuler le chargement des statistiques de commandes pour chaque client
          try {
            const ordersResponse = await fetch(`/api/v1/orders?user_id=${customer.id}`, {
              headers: { 'Authorization': `Bearer ${token}` }
            });

            if (ordersResponse.ok) {
              const ordersData = await ordersResponse.json();
              const userOrders = ordersData.data || [];

              return {
                ...customer,
                order_count: userOrders.length,
                total_spent: userOrders.reduce((sum: number, order: any) => sum + order.total, 0)
              };
            }
          } catch (error) {
            console.error('Erreur chargement stats client:', error);
          }

          return customer;
        })
      );

      setCustomers(mockCustomersWithStats);
    } catch (err) {
      console.error('Erreur lors du chargement des clients:', err);
    } finally {
      setCustomersLoading(false);
    }
  };

  const filteredCustomers = customers.filter(customer => {
    const matchesSearch =
      customer.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.full_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === 'Tous' ||
      (statusFilter === 'Actif' && customer.status === 'active') ||
      (statusFilter === 'Inactif' && customer.status === 'inactive');
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return <AdminLoadingState message="Chargement..." />;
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
            <h1 className="text-3xl font-bold mb-2">Clients 👥</h1>
            <p className="text-orange-100 text-lg">Gérez votre base de clients et prospects</p>
          </div>
          <div className="hidden md:block">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
              <i className="ri-user-line text-4xl text-white"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Métriques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total clients</p>
              <p className="text-2xl font-bold text-gray-900">{customers.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="ri-user-line text-2xl text-blue-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Clients actifs</p>
              <p className="text-2xl font-bold text-gray-900">
                {customers.filter(c => c.status === 'active').length}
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
              <p className="text-sm font-medium text-gray-600">Total commandes</p>
              <p className="text-2xl font-bold text-gray-900">
                {customers.reduce((sum, c) => sum + c.order_count, 0)}
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <i className="ri-shopping-bag-line text-2xl text-purple-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">CA total</p>
              <p className="text-2xl font-bold text-gray-900">
                {customers.reduce((sum, c) => sum + c.total_spent, 0).toFixed(0)} FCFA
              </p>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <i className="ri-money-dollar-circle-line text-2xl text-orange-600"></i>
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
              placeholder="Rechercher par email ou nom..."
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

      {/* Table des clients */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {customersLoading ? (
          <div className="p-8">
            <div className="animate-pulse space-y-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                  <div className="w-20 h-8 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="p-12 text-center">
            <i className="ri-user-line text-6xl text-gray-300 mb-4"></i>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Aucun client trouvé</h3>
            <p className="text-gray-600 mb-6">
              {searchQuery ? 'Aucun client ne correspond à votre recherche.' : 'Les clients inscrits apparaîtront ici.'}
            </p>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="px-6 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-semibold cursor-pointer whitespace-nowrap"
              >
                Réinitialiser la recherche
              </button>
            )}
          </div>
        ) : (
          <AdminTable
            columns={[
              { key: 'customer', header: 'Client', render: (_: any, item: any) => (
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#FE7C04] rounded-full flex items-center justify-center text-white font-bold">
                    {item.full_name[0]?.toUpperCase() || item.email[0]?.toUpperCase() || '?'}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-800">{item.full_name || item.email}</div>
                    <div className="text-xs text-gray-500">{item.email}</div>
                    {item.phone && (
                      <div className="text-xs text-gray-400">{item.phone}</div>
                    )}
                  </div>
                </div>
              )},
              { key: 'created_at', header: 'Inscription', render: (_: any, item: any) => (
                <div>
                  <div className="text-sm text-gray-600">
                    {new Date(item.created_at).toLocaleDateString('fr-FR')}
                  </div>
                  {item.last_login && (
                    <div className="text-xs text-gray-400">
                      Dernière connexion: {new Date(item.last_login).toLocaleDateString('fr-FR')}
                    </div>
                  )}
                </div>
              )},
              { key: 'orders', header: 'Commandes', render: (_: any, item: any) => (
                <div className="flex items-center gap-2">
                  <i className="ri-shopping-bag-line text-gray-400 text-sm"></i>
                  <span className="text-sm font-semibold text-gray-800">{item.order_count}</span>
                </div>
              )},
              { key: 'total_spent', header: 'Total dépensé', render: (_: any, item: any) => (
                <span className="text-sm font-semibold text-[#FE7C04]">
                  {item.total_spent.toFixed(2)} FCFA
                </span>
              )},
              { key: 'status', header: 'Statut', render: (_: any, item: any) => (
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  item.status === 'active'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {item.status === 'active' ? 'Actif' : 'Inactif'}
                </span>
              )}
            ]}
            data={filteredCustomers}
          />
        )}
      </div>
    </div>
  );
}
