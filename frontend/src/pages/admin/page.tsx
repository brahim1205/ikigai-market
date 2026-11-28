import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from 'store/useAuthStore';
import { usePopup } from '../../hooks/usePopup';
import { API_CONFIG } from '../../lib/apiConfig';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface DashboardStats {
  totalProducts: number;
  activeProducts: number;
  totalCategories: number;
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  recentProducts: any[];
  salesData: any[];
  categoryData: any[];
}

const COLORS = ['#FE7C04', '#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, accessToken, loading: authLoading } = useAuthStore();
  const { showError, showSuccess } = usePopup();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
  const [maintenanceSaving, setMaintenanceSaving] = useState(false);
  const [stats, setStats] = useState<DashboardStats>({
    totalProducts: 0,
    activeProducts: 0,
    totalCategories: 0,
    totalRevenue: 0,
    totalOrders: 0,
    totalCustomers: 0,
    recentProducts: [],
    salesData: [],
    categoryData: []
  });

  // Vérifier si l'utilisateur est admin
  useEffect(() => {
    const checkAdmin = async () => {
      // Attendre que l'auth soit initialisé
      if (authLoading) {
        return;
      }

      if (!user || !accessToken) {
        navigate('/login');
        return;
      }

      // Vérifier si l'utilisateur a le rôle admin
      if (user.role !== 'admin') {
        showError('Accès refusé', 'Vous n\'êtes pas administrateur');
        navigate('/');
        return;
      }

      setIsAdmin(true);
      setLoading(false);
    };

    checkAdmin();
  }, [user, accessToken, authLoading, navigate]);

  // Charger les statistiques du dashboard
  const loadDashboardStats = useCallback(async () => {
    if (!isAdmin || !accessToken) return;

    try {
      const API_BASE = API_CONFIG.BASE_URL;
      
      // Créer un AbortController pour gérer les timeouts
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const headers = {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      };

      try {
        // Charger les statistiques des produits
        const productsResponse = await fetch(`${API_BASE}/products/stats`, {
          headers,
          signal: controller.signal
        });

        let productsStats = {
          total_products: 0,
          active_products: 0,
          categories_count: 0
        };

        if (productsResponse.ok) {
          const data = await productsResponse.json();
          productsStats = data.data || productsStats;
        }

        // Charger les statistiques des commandes
        const ordersResponse = await fetch(`${API_BASE}/orders/stats`, {
          headers,
          signal: controller.signal
        });

        let ordersStats = {
          total_orders: 0,
          total_revenue: 0,
          average_order: 0
        };

        if (ordersResponse.ok) {
          const data = await ordersResponse.json();
          ordersStats = data.data || ordersStats;
        }

        // Charger les produits récents
        const recentProductsResponse = await fetch(`${API_BASE}/products?page=1&limit=5&sort_by=created_at&sort_order=desc`, {
          headers,
          signal: controller.signal
        });

        let recentProducts = [];
        if (recentProductsResponse.ok) {
          const data = await recentProductsResponse.json();
          recentProducts = data.data || [];
        }

        // Générer les données de ventes (7 derniers jours)
        const salesData = generateSalesData(ordersStats);

        // Charger les statistiques des catégories depuis l'API
        const categoriesResponse = await fetch(`${API_BASE}/categories/stats`, {
          headers,
          signal: controller.signal
        });

        let categoryData = [];
        if (categoriesResponse.ok) {
          const data = await categoriesResponse.json();
          const categoriesStats = Array.isArray(data.data) ? data.data : [];
          // Transformer les données pour le graphique
          categoryData = categoriesStats.map((cat: any) => ({
            name: cat.name || "Sans nom",
            value: Number(cat.product_count) || 0
          })).filter((cat: any) => cat.value > 0); // Ne garder que les catégories avec des produits
        }

        // Si aucune donnée de catégorie, utiliser des données vides
        if (categoryData.length === 0) {
          categoryData = [{ name: 'Aucune donnée', value: 1 }];
        }

        setStats({
          totalProducts: productsStats.total_products,
          activeProducts: productsStats.active_products,
          totalCategories: productsStats.categories_count,
          totalRevenue: ordersStats.total_revenue,
          totalOrders: ordersStats.total_orders,
          totalCustomers: Math.floor(ordersStats.total_orders * 0.7), // Estimation
          recentProducts: recentProducts,
          salesData: salesData,
          categoryData: categoryData
        });
      } catch (fetchError: any) {
        if (fetchError.name === 'AbortError') {
          // Error silently ignored;
        } else {
          // Error silently ignored;
        }
      } finally {
        clearTimeout(timeoutId);
      }
    } catch (err) {
      // Error silently ignored;
    }
  }, [isAdmin, accessToken]);

  const loadMaintenanceStatus = useCallback(async () => {
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/maintenance`);
      if (!response.ok) return;

      const payload = await response.json();
      setMaintenanceEnabled(payload?.data?.maintenance === true);
    } catch {
      // Ne bloque pas le dashboard si le statut est indisponible.
    }
  }, []);

  const toggleMaintenanceMode = async () => {
    if (!accessToken || maintenanceSaving) return;

    const nextValue = !maintenanceEnabled;
    setMaintenanceSaving(true);

    try {
      const headers = {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      };

      const currentResponse = await fetch(`${API_CONFIG.BASE_URL}/admin/settings/store_settings`, {
        headers,
      });

      let storeSettings: Record<string, unknown> = {
        storeName: 'Ikigai Market',
        maintenance: false,
        maintenanceMessage:
          'Le site est actuellement en mode maintenance. Nous revenons très bientôt.',
      };

      if (currentResponse.ok) {
        const payload = await currentResponse.json();
        const rawValue = payload?.data?.value;
        if (typeof rawValue === 'string') {
          try {
            storeSettings = { ...storeSettings, ...JSON.parse(rawValue) };
          } catch {
            // Garde les valeurs par défaut si le paramètre existant est invalide.
          }
        }
      }

      const updatedSettings = {
        ...storeSettings,
        maintenance: nextValue,
      };

      const saveResponse = await fetch(`${API_CONFIG.BASE_URL}/admin/settings`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          key: 'store_settings',
          value: JSON.stringify(updatedSettings),
          description: 'Paramètres boutique administrateur',
          category: 'store',
        }),
      });

      if (!saveResponse.ok) {
        throw new Error('Échec de sauvegarde');
      }

      setMaintenanceEnabled(nextValue);
      showSuccess(
        'Mode maintenance',
        nextValue ? 'Le site public affiche maintenant le message de maintenance.' : 'Le site public est de nouveau accessible.'
      );
    } catch (error) {
      showError('Erreur', "Impossible de modifier le mode maintenance.");
    } finally {
      setMaintenanceSaving(false);
    }
  };

  useEffect(() => {
    if (isAdmin && !authLoading) {
      loadDashboardStats();
      loadMaintenanceStatus();
    }
  }, [isAdmin, authLoading, loadDashboardStats, loadMaintenanceStatus]);

  const generateSalesData = (ordersStats: any) => {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return date.toLocaleDateString('fr-FR', { weekday: 'short' });
    });

    // Simuler des ventes basées sur les statistiques totales
    const baseSales = ordersStats.total_revenue / 7;
    return last7Days.map((day) => ({
      day: day.charAt(0).toUpperCase() + day.slice(1),
      sales: Math.floor(baseSales + (Math.random() - 0.5) * baseSales * 0.5)
    }));
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center">
        <div className="text-center">
          <i className="ri-loader-4-line text-4xl text-[#FE7C04] animate-spin"></i>
          <p className="mt-4 text-gray-600 text-sm">Vérification de l'authentification...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-[#FE7C04] to-[#E56D03] rounded-xl p-8 text-white shadow-lg">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Bienvenue, {user?.firstName || 'Admin'} ! 👋</h1>
            <p className="text-orange-100 text-lg">Voici un aperçu de votre boutique IKIGAÏ Market</p>
          </div>
          <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row gap-3 sm:items-center">
            <div className="rounded-lg bg-white/15 px-4 py-3">
              <div className="text-xs uppercase tracking-wide text-orange-100">Mode maintenance</div>
              <div className="mt-1 flex items-center gap-2 text-sm font-semibold">
                <span className={`h-2.5 w-2.5 rounded-full ${maintenanceEnabled ? 'bg-yellow-200' : 'bg-green-200'}`}></span>
                {maintenanceEnabled ? 'Actif' : 'Désactivé'}
              </div>
            </div>
            <button
              type="button"
              onClick={toggleMaintenanceMode}
              disabled={maintenanceSaving}
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition-colors disabled:opacity-60 ${
                maintenanceEnabled
                  ? 'bg-white text-[#E56D03] hover:bg-orange-50'
                  : 'bg-gray-900 text-white hover:bg-gray-800'
              }`}
            >
              <i className={maintenanceSaving ? 'ri-loader-4-line animate-spin' : 'ri-tools-line'}></i>
              {maintenanceSaving
                ? 'Sauvegarde...'
                : maintenanceEnabled
                  ? 'Désactiver'
                  : 'Activer'}
            </button>
          </div>
        </div>
      </div>

      {/* Métriques principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-sm font-medium text-gray-600 uppercase tracking-wide">Total Produits</span>
              <div className="text-3xl font-bold text-gray-800 mt-1">{stats.totalProducts}</div>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <i className="ri-shopping-bag-line text-xl text-[#FE7C04]"></i>
            </div>
          </div>
          <div className="flex items-center gap-1 text-sm text-green-600">
            <i className="ri-arrow-up-line"></i>
            <span className="font-medium">{stats.activeProducts} actifs</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-sm font-medium text-gray-600 uppercase tracking-wide">Catégories</span>
              <div className="text-3xl font-bold text-gray-800 mt-1">{stats.totalCategories}</div>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="ri-folder-line text-xl text-blue-600"></i>
            </div>
          </div>
          <div className="text-sm text-gray-500 font-medium">Catégories actives</div>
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
            <span className="font-medium">+12.5%</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-sm font-medium text-gray-600 uppercase tracking-wide">Clients</span>
              <div className="text-3xl font-bold text-gray-800 mt-1">{stats.totalCustomers}</div>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <i className="ri-user-line text-xl text-purple-600"></i>
            </div>
          </div>
          <div className="flex items-center gap-1 text-sm text-green-600">
            <i className="ri-arrow-up-line"></i>
            <span className="font-medium">+8.3%</span>
          </div>
        </div>
      </div>

      {/* Produits récents et actions rapides */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Produits récents */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <i className="ri-shopping-bag-line text-xl text-green-600"></i>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">Produits récents</h3>
                <p className="text-sm text-gray-600">Derniers produits ajoutés</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/admin/catalog')}
              className="text-[#FE7C04] hover:text-[#E56D03] text-sm font-medium flex items-center gap-1 transition-colors"
            >
              Voir tout <i className="ri-arrow-right-line"></i>
            </button>
          </div>
          <div className="space-y-3">
            {stats.recentProducts.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="ri-shopping-bag-line text-3xl text-gray-400"></i>
                </div>
                <p className="text-gray-500 font-medium">Aucun produit trouvé</p>
                <p className="text-sm text-gray-400 mt-1">Les nouveaux produits apparaîtront ici</p>
              </div>
            ) : (
              stats.recentProducts.map((product) => (
                <div key={product.id} className="flex items-center gap-4 p-4 hover:bg-gray-50 rounded-lg transition-colors border border-gray-100">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-14 h-14 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-gray-800">{product.name}</div>
                    <div className="text-sm font-bold text-[#FE7C04]">{product.price.toLocaleString()} FCFA</div>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                    product.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {product.is_active ? 'Actif' : 'Inactif'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Actions rapides */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <i className="ri-flashlight-line text-xl text-purple-600"></i>
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">Actions rapides</h3>
              <p className="text-sm text-gray-600">Accès rapide aux fonctionnalités</p>
            </div>
          </div>
          <div className="space-y-3">
            <button
              onClick={() => navigate('/admin/catalog')}
              className="w-full flex items-center gap-4 p-4 bg-gradient-to-r from-[#FE7C04] to-[#E56D03] text-white rounded-lg hover:from-[#E56D03] hover:to-[#D45A02] transition-all transform hover:scale-[1.02] shadow-sm"
            >
              <i className="ri-add-line text-xl"></i>
              <span className="text-sm font-medium">Ajouter un produit</span>
            </button>

            <button
              onClick={() => navigate('/admin/categories')}
              className="w-full flex items-center gap-4 p-4 border-2 border-gray-200 text-gray-700 rounded-lg hover:border-[#FE7C04] hover:text-[#FE7C04] transition-all hover:shadow-sm"
            >
              <i className="ri-folder-line text-xl"></i>
              <span className="text-sm font-medium">Gérer les catégories</span>
            </button>

            <button
              onClick={() => navigate('/admin/analytics')}
              className="w-full flex items-center gap-4 p-4 border-2 border-gray-200 text-gray-700 rounded-lg hover:border-blue-500 hover:text-blue-600 transition-all hover:shadow-sm"
            >
              <i className="ri-bar-chart-box-line text-xl"></i>
              <span className="text-sm font-medium">Voir les analyses</span>
            </button>

            <button
              onClick={() => navigate('/admin/customers')}
              className="w-full flex items-center gap-4 p-4 border-2 border-gray-200 text-gray-700 rounded-lg hover:border-green-500 hover:text-green-600 transition-all hover:shadow-sm"
            >
              <i className="ri-user-line text-xl"></i>
              <span className="text-sm font-medium">Gérer les clients</span>
            </button>
          </div>
        </div>
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Graphique des ventes */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <i className="ri-line-chart-line text-xl text-[#FE7C04]"></i>
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">Ventes des 7 derniers jours</h3>
              <p className="text-sm text-gray-600">Évolution des ventes quotidiennes</p>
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
                formatter={(value) => [`${value} FCFA`, 'Ventes']}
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

        {/* Répartition par catégories */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="ri-pie-chart-line text-xl text-blue-600"></i>
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">Répartition par catégories</h3>
              <p className="text-sm text-gray-600">Distribution des produits</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={stats.categoryData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={90}
                innerRadius={40}
                fill="#8884d8"
                dataKey="value"
                stroke="white"
                strokeWidth={2}
              >
                {stats.categoryData.map((entry, index) => (
                  <Cell key={`cell-${entry.name}-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
