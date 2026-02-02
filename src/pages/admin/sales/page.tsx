import { useState, useEffect } from 'react';
import { useAdminCheck } from 'lib/useAdminCheck';
import { useAuthStore } from 'store/useAuthStore';
import { usePopup } from '../../../hooks/usePopup';
import { AdminLoadingState, AdminTable, AdminPagination } from 'components/admin';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Order {
  id: string;
  user_id: string;
  total: number;
  status: string;
  payment_method: string;
  payment_status: string;
  created_at: string;
  user: {
    id: string;
    full_name: string;
    phone: string;
    email: string;
  };
  order_items: any[];
}

interface SalesStats {
  totalOrders: number;
  totalRevenue: number;
  averageOrder: number;
  pendingOrders: number;
  completedOrders: number;
  salesData: any[];
  recentOrders: Order[];
}

export default function AdminSalesPage() {
  const { isAdmin, loading } = useAdminCheck();
  const { showSuccess, showError } = usePopup();
  const [stats, setStats] = useState<SalesStats>({
    totalOrders: 0,
    totalRevenue: 0,
    averageOrder: 0,
    pendingOrders: 0,
    completedOrders: 0,
    salesData: [],
    recentOrders: []
  });
  const [orders, setOrders] = useState<Order[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('Tous');


  useEffect(() => {
    if (isAdmin) {
      loadSalesData();
    }
  }, [isAdmin]);

  const loadSalesData = async () => {
    try {
      const token = useAuthStore.getState().accessToken;
      if (!token) return;

      // Charger les statistiques des commandes
      const statsResponse = await fetch('/api/v1/orders/stats', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      let ordersStats = {
        total_orders: 0,
        total_revenue: 0,
        average_order: 0,
        pending_orders: 0,
        completed_orders: 0,
        cancelled_orders: 0
      };

      if (statsResponse.ok) {
        ordersStats = await statsResponse.json().then(data => data.data);
      }

      // Charger la liste des commandes
      const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://ikiga-market-backend.onrender.com/api/v1';
      const ordersResponse = await fetch(`${API_BASE}/orders?page=${currentPage}&limit=${itemsPerPage}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      let ordersData = [];
      if (ordersResponse.ok) {
        const responseData = await ordersResponse.json();
        ordersData = responseData.data || [];
      }

      // Générer les données de ventes (7 derniers jours)
      const salesData = generateSalesData(ordersData);

      setStats({
        totalOrders: ordersStats.total_orders,
        totalRevenue: ordersStats.total_revenue,
        averageOrder: ordersStats.average_order,
        pendingOrders: ordersStats.pending_orders,
        completedOrders: ordersStats.completed_orders,
        salesData,
        recentOrders: ordersData.slice(0, 10)
      });

      setOrders(ordersData);
    } catch (err) {
      // Error silently ignored;
    }
  };

  const generateSalesData = (orders: Order[]) => {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return date.toISOString().split('T')[0];
    });

    return last7Days.map(date => {
      const dayOrders = orders.filter(order =>
        order.created_at.startsWith(date)
      );
      return {
        day: new Date(date).toLocaleDateString('fr-FR', { weekday: 'short' }),
        sales: dayOrders.reduce((sum, order) => sum + order.total, 0),
        orders: dayOrders.length
      };
    });
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      const token = useAuthStore.getState().accessToken;
      if (!token) return;

      const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://ikiga-market-backend.onrender.com/api/v1';
      const response = await fetch(`${API_BASE}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Erreur lors de la mise à jour');
      }

      // Recharger les données
      loadSalesData();
      showSuccess('Succès', 'Statut de la commande mis à jour avec succès');
    } catch (err: any) {
      // Error silently ignored;
      showError('Erreur', err.message);
    }
  };

  const filteredOrders = orders.filter(order => {
    const matchesStatus = statusFilter === 'Tous' || order.status === statusFilter;
    return matchesStatus;
  });

  const itemsPerPage = 20;
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const statusOptions = ['Tous', 'pending', 'processing', 'shipped', 'completed', 'cancelled'];
  const statusLabels = {
    pending: 'En attente',
    processing: 'En traitement',
    shipped: 'Expédié',
    completed: 'Terminé',
    cancelled: 'Annulé'
  };

  const orderColumns = [
    {
      key: 'id',
      header: 'Commande',
      render: (value: string) => <div className="text-sm font-medium text-gray-800">#{value}</div>
    },
    {
      key: 'user',
      header: 'Client',
      render: (value: any) => <div className="text-sm text-gray-600">{value?.full_name || 'N/A'}</div>
    },
    {
      key: 'total',
      header: 'Montant',
      render: (value: number) => <div className="text-sm font-semibold text-gray-800">{value.toLocaleString()} FCFA</div>
    },
    {
      key: 'status',
      header: 'Statut',
      render: (value: string, order: Order) => (
        <select
          value={value}
          onChange={(e) => updateOrderStatus(order.id, e.target.value)}
          className={`px-2 py-1 rounded-full text-xs font-medium cursor-pointer border-0 ${
            value === 'delivered' ? 'bg-green-100 text-green-800' :
            value === 'pending' ? 'bg-yellow-100 text-yellow-800' :
            value === 'processing' ? 'bg-blue-100 text-blue-800' :
            value === 'shipped' ? 'bg-purple-100 text-purple-800' :
            'bg-red-100 text-red-800'
          }`}
        >
          {Object.entries(statusLabels).map(([statusValue, label]) => (
            <option key={statusValue} value={statusValue}>{label}</option>
          ))}
        </select>
      )
    },
    {
      key: 'created_at',
      header: 'Date',
      render: (value: string) => (
        <div className="text-sm text-gray-600">
          {new Date(value).toLocaleDateString('fr-FR')}
        </div>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (value: any, order: Order) => (
        <button
          onClick={() => window.open(`/admin/orders/${order.id}`, '_blank')}
          className="text-[#FE7C04] hover:text-[#E56D03] text-sm font-medium"
        >
          Voir détails
        </button>
      )
    }
  ];

  if (loading) {
    return <AdminLoadingState message="Chargement des ventes..." />;
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-[#FE7C04] to-[#E56D03] rounded-xl p-8 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Gestion des Ventes 📊</h1>
            <p className="text-orange-100 text-lg">Suivez vos performances commerciales et gérez vos commandes</p>
          </div>
          <div className="hidden md:block">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
              <i className="ri-shopping-bag-line text-4xl text-white"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Métriques principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-sm font-medium text-gray-600 uppercase tracking-wide">Total Commandes</span>
              <div className="text-3xl font-bold text-gray-800 mt-1">{stats.totalOrders}</div>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <i className="ri-shopping-bag-line text-xl text-[#FE7C04]"></i>
            </div>
          </div>
          <div className="flex items-center gap-1 text-sm text-green-600">
            <i className="ri-arrow-up-line"></i>
            <span className="font-medium">+12.5%</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-sm font-medium text-gray-600 uppercase tracking-wide">Chiffre d'affaires</span>
              <div className="text-3xl font-bold text-gray-800 mt-1">{stats.totalRevenue.toLocaleString()} FCFA</div>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <i className="ri-money-euro-circle-line text-xl text-green-600"></i>
            </div>
          </div>
          <div className="flex items-center gap-1 text-sm text-green-600">
            <i className="ri-arrow-up-line"></i>
            <span className="font-medium">+8.3%</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-sm font-medium text-gray-600 uppercase tracking-wide">Panier moyen</span>
              <div className="text-3xl font-bold text-gray-800 mt-1">{stats.averageOrder.toLocaleString()} FCFA</div>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <i className="ri-shopping-cart-line text-xl text-purple-600"></i>
            </div>
          </div>
          <div className="flex items-center gap-1 text-sm text-green-600">
            <i className="ri-arrow-up-line"></i>
            <span className="font-medium">+5.7%</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-sm font-medium text-gray-600 uppercase tracking-wide">Commandes en attente</span>
              <div className="text-3xl font-bold text-gray-800 mt-1">{stats.pendingOrders}</div>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <i className="ri-time-line text-xl text-yellow-600"></i>
            </div>
          </div>
          <div className="text-sm text-gray-500 font-medium">À traiter</div>
        </div>
      </div>

      {/* Toutes les commandes - Entre les stats et les graphiques */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#FE7C04] rounded-lg flex items-center justify-center">
                <i className="ri-shopping-bag-line text-xl text-white"></i>
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-800">Toutes les commandes</h3>
                <p className="text-sm text-gray-600">{filteredOrders.length} commande(s) trouvée(s)</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent cursor-pointer bg-white"
              >
                {statusOptions.map(status => (
                  <option key={status} value={status}>
                    {status === 'Tous' ? 'Tous les statuts' : statusLabels[status as keyof typeof statusLabels]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <AdminTable
          data={paginatedOrders}
          columns={orderColumns}
          emptyMessage="Les commandes apparaîtront ici une fois que les clients commenceront à acheter."
          emptyIcon="ri-shopping-bag-line"
        />

        <AdminPagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredOrders.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* Graphiques et analyses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Évolution des ventes */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <i className="ri-line-chart-line text-xl text-[#FE7C04]"></i>
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">Évolution des ventes</h3>
              <p className="text-sm text-gray-600">Performance des 7 derniers jours</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={stats.salesData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#6b7280' }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#6b7280' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
                formatter={(value, name) => [
                  name === 'sales' ? `${value} FCFA` : value,
                  name === 'sales' ? 'Ventes' : 'Commandes'
                ]}
              />
              <Line
                type="monotone"
                dataKey="sales"
                stroke="#FE7C04"
                strokeWidth={3}
                dot={{ fill: '#FE7C04', strokeWidth: 2, r: 6 }}
                activeDot={{ r: 8, stroke: '#FE7C04', strokeWidth: 2, fill: 'white' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Commandes par statut */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="ri-pie-chart-line text-xl text-blue-600"></i>
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">Répartition par statut</h3>
              <p className="text-sm text-gray-600">État des commandes</p>
            </div>
          </div>
          <div className="space-y-4">
            {Object.entries(statusLabels).map(([status, label]) => {
              const count = orders.filter(order => order.status === status).length;
              const percentage = stats.totalOrders > 0 ? (count / stats.totalOrders) * 100 : 0;
              return (
                <div key={status} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded-full ${
                      status === 'completed' ? 'bg-green-500' :
                      status === 'pending' ? 'bg-yellow-500' :
                      status === 'processing' ? 'bg-blue-500' :
                      status === 'shipped' ? 'bg-purple-500' :
                      'bg-red-500'
                    }`}></div>
                    <span className="text-sm font-medium text-gray-700">{label}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-gray-800">{count}</span>
                    <div className="w-20 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-[#FE7C04] h-2 rounded-full transition-all duration-300"
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                    <span className="text-xs text-gray-500 w-8 text-right">{percentage.toFixed(0)}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
