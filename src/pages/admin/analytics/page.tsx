import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore as useAuth } from 'store/useAuthStore';
import { usePopup } from '@/hooks/usePopup';
import { getAnalyticsService, ApiError } from '../../../services/analyticsService';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';

export default function AdminAnalyticsPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { showError } = usePopup();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d');
  const [analyticsData, setAnalyticsData] = useState(null);
  const [salesData, setSalesData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [trafficData, setTrafficData] = useState([]);

  useEffect(() => {
    const checkAdmin = async () => {
      if (!user) {
        navigate('/login');
        return;
      }

      try {
        // Vérification frontend uniquement - utiliser le rôle du user depuis le store
        if (user.role !== 'ADMIN') {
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

  // Fonction pour charger les données d'analyse
  const loadAnalyticsData = async (period = timeRange) => {
    try {
      setAnalyticsLoading(true);
      const analyticsService = getAnalyticsService();

      // Charger les données générales
      const analytics = await analyticsService.getAnalytics({ period: period as '7d' | '30d' | '3m' | '12m' });

      // Charger les données de ventes par période
      const sales = await analyticsService.getSalesByPeriod({ period: period as '7d' | '30d' | '3m' | '12m' });

      // Charger les données par catégorie
      const categories = await analyticsService.getCategoryStats({ period: period as '7d' | '30d' | '3m' | '12m' });

      // Charger les sources de trafic
      const traffic = await analyticsService.getTrafficSources({ period: period as '7d' | '30d' | '3m' | '12m' });

      // Charger les métriques de conversion
      const conversion = await analyticsService.getConversionMetrics({ period: period as '7d' | '30d' | '3m' | '12m' });

      setAnalyticsData({
        ...analytics,
        conversionRate: conversion.conversionRate,
        retentionRate: conversion.retentionRate,
        pagesPerSession: conversion.pagesPerSession
      });

      // Transformer les données pour les graphiques
      setSalesData(sales.map(item => ({
        day: new Date(item.date).toLocaleDateString('fr-FR', { weekday: 'short' }),
        ventes: item.revenue,
        commandes: item.orders
      })));

      setCategoryData(categories.map((item, index) => ({
        name: item.category,
        value: item.percentage,
        color: ['#FE7C04', '#10B981', '#3B82F6', '#8B5CF6', '#F59E0B'][index % 5]
      })));

      setTrafficData(traffic.map(item => ({
        source: item.source,
        visitors: item.visitors,
        percentage: item.percentage
      })));

    } catch (err) {
      if (err instanceof ApiError) {
        showError('Erreur', err.message);
      } else {
        showError('Erreur', 'Une erreur est survenue lors du chargement des analyses');
      }
    } finally {
      setAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadAnalyticsData();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin && timeRange) {
      loadAnalyticsData(timeRange);
    }
  }, [timeRange, isAdmin]);

  if (authLoading || loading || analyticsLoading) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center">
        <div className="text-center">
          <i className="ri-loader-4-line text-4xl text-[#FE7C04] animate-spin"></i>
          <p className="mt-4 text-gray-600 text-sm">Chargement des analyses...</p>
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
            <h1 className="text-3xl font-bold mb-2">Analyses 📊</h1>
            <p className="text-orange-100 text-lg">Suivez les performances de votre boutique en ligne</p>
          </div>
          <div className="hidden md:block">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
              <i className="ri-bar-chart-line text-4xl text-white"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Filtres de période */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">Période d'analyse :</span>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent cursor-pointer bg-white"
            >
              <option value="7d">7 derniers jours</option>
              <option value="30d">30 derniers jours</option>
              <option value="3m">3 derniers mois</option>
              <option value="12m">12 derniers mois</option>
            </select>
          </div>
          <div className="text-sm text-gray-500">
            Données mises à jour il y a 5 min
          </div>
        </div>
      </div>

      {/* Métriques principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-sm font-medium text-gray-600 uppercase tracking-wide">Chiffre d'affaires</span>
              <div className="text-3xl font-bold text-gray-800 mt-1">{analyticsData?.totalRevenue?.toLocaleString() || 0} FCFA</div>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <i className="ri-money-euro-circle-line text-xl text-green-600"></i>
            </div>
          </div>
          <div className="flex items-center gap-1 text-sm text-green-600">
            <i className="ri-arrow-up-line"></i>
            <span className="font-medium">+12.5%</span>
            <span className="text-gray-500 ml-1">vs période précédente</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-sm font-medium text-gray-600 uppercase tracking-wide">Total commandes</span>
              <div className="text-3xl font-bold text-gray-800 mt-1">{analyticsData?.totalOrders || 0}</div>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <i className="ri-shopping-bag-line text-xl text-[#FE7C04]"></i>
            </div>
          </div>
          <div className="flex items-center gap-1 text-sm text-green-600">
            <i className="ri-arrow-up-line"></i>
            <span className="font-medium">+8.3%</span>
            <span className="text-gray-500 ml-1">vs période précédente</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-sm font-medium text-gray-600 uppercase tracking-wide">Clients actifs</span>
              <div className="text-3xl font-bold text-gray-800 mt-1">{analyticsData?.totalCustomers || 0}</div>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="ri-user-line text-xl text-blue-600"></i>
            </div>
          </div>
          <div className="flex items-center gap-1 text-sm text-green-600">
            <i className="ri-arrow-up-line"></i>
            <span className="font-medium">+15.2%</span>
            <span className="text-gray-500 ml-1">vs période précédente</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-sm font-medium text-gray-600 uppercase tracking-wide">Panier moyen</span>
              <div className="text-3xl font-bold text-gray-800 mt-1">{analyticsData?.averageOrderValue?.toLocaleString() || 0} FCFA</div>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <i className="ri-shopping-cart-line text-xl text-purple-600"></i>
            </div>
          </div>
          <div className="flex items-center gap-1 text-sm text-green-600">
            <i className="ri-arrow-up-line"></i>
            <span className="font-medium">+5.7%</span>
            <span className="text-gray-500 ml-1">vs période précédente</span>
          </div>
        </div>
      </div>

      {/* Graphiques principaux */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Évolution des ventes */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <i className="ri-line-chart-line text-xl text-[#FE7C04]"></i>
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">Évolution des ventes</h3>
              <p className="text-sm text-gray-600">Chiffre d'affaires des 7 derniers jours</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={salesData}>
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
                tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
                formatter={(value) => [`${value.toLocaleString()} FCFA`, 'Ventes']}
              />
              <Line
                type="monotone"
                dataKey="ventes"
                stroke="#FE7C04"
                strokeWidth={3}
                dot={{ fill: '#FE7C04', strokeWidth: 2, r: 6 }}
                activeDot={{ r: 8, stroke: '#FE7C04', strokeWidth: 2, fill: 'white' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Répartition par catégorie */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="ri-pie-chart-line text-xl text-blue-600"></i>
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">Ventes par catégorie</h3>
              <p className="text-sm text-gray-600">Répartition des revenus</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
              >
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [`${value}%`, 'Part']} />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 mt-4">
            {categoryData.map((item, index) => (
              <div key={index} className="flex items-center gap-2 text-sm">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                ></div>
                <span className="text-gray-600">{item.name}</span>
                <span className="font-medium text-gray-800 ml-auto">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section trafic et conversion */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sources de trafic */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <i className="ri-global-line text-xl text-green-600"></i>
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">Sources de trafic</h3>
              <p className="text-sm text-gray-600">Visiteurs par canal</p>
            </div>
          </div>
          <div className="space-y-4">
            {trafficData.map((source, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="text-sm font-medium text-gray-800">{source.source}</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-sm font-bold text-gray-800">{source.visitors.toLocaleString()}</div>
                    <div className="text-xs text-gray-500">{source.percentage}%</div>
                  </div>
                  <div className="w-16 bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-[#FE7C04] h-2 rounded-full transition-all duration-300"
                      style={{ width: `${source.percentage}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Métriques de conversion */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <i className="ri-exchange-line text-xl text-purple-600"></i>
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">Conversion</h3>
              <p className="text-sm text-gray-600">Taux de transformation</p>
            </div>
          </div>
          <div className="space-y-6">
            <div className="text-center">
              <div className="text-4xl font-bold text-gray-800 mb-2">{(analyticsData?.conversionRate * 100 || 0).toFixed(1)}%</div>
              <div className="text-sm text-gray-600 mb-3">Taux de conversion global</div>
              <div className="flex items-center justify-center gap-1 text-sm text-green-600">
                <i className="ri-arrow-up-line"></i>
                <span>+0.5% vs mois dernier</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-[#FE7C04]">{(analyticsData?.retentionRate * 100 || 0).toFixed(0)}%</div>
                <div className="text-xs text-gray-600">Taux de rétention</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{analyticsData?.pagesPerSession?.toFixed(1) || 0}</div>
                <div className="text-xs text-gray-600">Pages/visite</div>
              </div>
            </div>
          </div>
        </div>

        {/* Produits populaires */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <i className="ri-trophy-line text-xl text-orange-600"></i>
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">Top produits</h3>
              <p className="text-sm text-gray-600">Meilleures ventes</p>
            </div>
          </div>
          <div className="space-y-4">
            {analyticsData?.topProducts?.slice(0, 5).map((product, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-[#FE7C04] rounded-lg flex items-center justify-center text-white text-xs font-bold">
                    {index + 1}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-800">{product.name}</div>
                    <div className="text-xs text-gray-500">{product.sales} ventes</div>
                  </div>
                </div>
                <div className="text-sm font-bold text-[#FE7C04]">{product.revenue.toLocaleString()} FCFA</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Graphique des commandes */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
            <i className="ri-bar-chart-2-line text-xl text-indigo-600"></i>
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800">Évolution des commandes</h3>
            <p className="text-sm text-gray-600">Nombre de commandes par jour</p>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={salesData}>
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
              formatter={(value) => [value, 'Commandes']}
            />
            <Bar
              dataKey="commandes"
              fill="#FE7C04"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
