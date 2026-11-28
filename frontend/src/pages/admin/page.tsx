import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from 'store/useAuthStore';
import { usePopup } from '../../hooks/usePopup';
import { apiRequest } from '../../lib/apiClient';
import StatCard from './dashboard/StatCard';
import MaintenanceToggle from './dashboard/MaintenanceToggle';
import RecentProducts, { type RecentProduct } from './dashboard/RecentProducts';
import QuickActions from './dashboard/QuickActions';
import { CategoryChart, SalesChart } from './dashboard/DashboardCharts';
import {
  buildLast7Days,
  toCategorySlices,
  type CategorySlice,
  type DailySales,
  type SalesPoint,
} from './dashboard/dashboardData';

interface DashboardStats {
  totalProducts: number;
  activeProducts: number;
  totalCategories: number;
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  recentProducts: RecentProduct[];
  salesData: SalesPoint[];
  categoryData: CategorySlice[];
}

const EMPTY_STATS: DashboardStats = {
  totalProducts: 0,
  activeProducts: 0,
  totalCategories: 0,
  totalRevenue: 0,
  totalOrders: 0,
  totalCustomers: 0,
  recentProducts: [],
  salesData: buildLast7Days([]),
  categoryData: [],
};

const DEFAULT_STORE_SETTINGS = {
  storeName: 'Ikigai Market',
  maintenance: false,
  maintenanceMessage: 'Le site est actuellement en mode maintenance. Nous revenons très bientôt.',
};

/** Requête qui ne bloque pas le tableau de bord en cas d'échec. */
const safeGet = async <T,>(endpoint: string, fallback: T): Promise<T> => {
  try {
    const response = await apiRequest<{ data?: T }>(endpoint);
    return response.data ?? fallback;
  } catch (error) {
    console.error(`Erreur tableau de bord (${endpoint}):`, error);
    return fallback;
  }
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuthStore();
  const { showError, showSuccess } = usePopup();
  const [isAdmin, setIsAdmin] = useState(false);
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
  const [maintenanceSaving, setMaintenanceSaving] = useState(false);
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'admin') {
      showError('Accès refusé', "Vous n'êtes pas administrateur");
      navigate('/');
      return;
    }
    setIsAdmin(true);
  }, [user, authLoading, navigate]);

  const loadDashboardStats = useCallback(async () => {
    const [productStats, orderStats, recentProducts, sales, categoryStats, analytics] = await Promise.all([
      safeGet('/products/stats', { total_products: 0, active_products: 0, categories_count: 0 }),
      safeGet('/orders/stats', { total_orders: 0, total_revenue: 0 }),
      safeGet<RecentProduct[]>('/products?page=1&limit=5&sort_by=created_at&sort_order=desc', []),
      safeGet<DailySales[]>('/analytics/sales?period=7d', []),
      safeGet<Array<{ name?: string; product_count?: number }>>('/categories/stats', []),
      safeGet('/analytics?period=12m', { totalCustomers: 0 }),
    ]);

    setStats({
      totalProducts: productStats.total_products,
      activeProducts: productStats.active_products,
      totalCategories: productStats.categories_count,
      totalRevenue: orderStats.total_revenue,
      totalOrders: orderStats.total_orders,
      totalCustomers: analytics.totalCustomers,
      recentProducts: Array.isArray(recentProducts) ? recentProducts : [],
      salesData: buildLast7Days(Array.isArray(sales) ? sales : []),
      categoryData: toCategorySlices(Array.isArray(categoryStats) ? categoryStats : []),
    });
  }, []);

  const loadMaintenanceStatus = useCallback(async () => {
    try {
      const payload = await apiRequest<{ data?: { maintenance?: boolean } }>('/maintenance', { skipAuth: true });
      setMaintenanceEnabled(payload?.data?.maintenance === true);
    } catch {
      // Ne bloque pas le dashboard si le statut est indisponible.
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      loadDashboardStats();
      loadMaintenanceStatus();
    }
  }, [isAdmin, loadDashboardStats, loadMaintenanceStatus]);

  const toggleMaintenanceMode = async () => {
    if (maintenanceSaving) return;
    const nextValue = !maintenanceEnabled;
    setMaintenanceSaving(true);

    try {
      // Préserve les autres réglages boutique : on ne modifie que le drapeau de maintenance
      const raw = await safeGet<{ value?: string } | null>('/admin/settings/store_settings', null);
      let storeSettings: Record<string, unknown> = { ...DEFAULT_STORE_SETTINGS };
      if (typeof raw?.value === 'string') {
        try {
          storeSettings = { ...storeSettings, ...JSON.parse(raw.value) };
        } catch {
          // Garde les valeurs par défaut si le paramètre existant est invalide.
        }
      }

      await apiRequest('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          key: 'store_settings',
          value: JSON.stringify({ ...storeSettings, maintenance: nextValue }),
          description: 'Paramètres boutique administrateur',
          category: 'store',
        }),
      });

      setMaintenanceEnabled(nextValue);
      showSuccess(
        'Mode maintenance',
        nextValue
          ? 'Le site public affiche maintenant le message de maintenance.'
          : 'Le site public est de nouveau accessible.'
      );
    } catch {
      showError('Erreur', 'Impossible de modifier le mode maintenance.');
    } finally {
      setMaintenanceSaving(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center">
        <div className="text-center">
          <i className="ri-loader-4-line text-4xl text-brand animate-spin"></i>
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
      <div className="bg-gradient-to-r from-brand to-brand-hover rounded-xl p-8 text-white shadow-lg">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Bienvenue, {user?.firstName || 'Admin'}</h1>
            <p className="text-orange-100 text-lg">Voici un aperçu de votre boutique IKIGAÏ Market</p>
          </div>
          <MaintenanceToggle enabled={maintenanceEnabled} saving={maintenanceSaving} onToggle={toggleMaintenanceMode} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          label="Total Produits"
          value={stats.totalProducts}
          icon="ri-shopping-bag-line text-brand"
          iconClass="bg-orange-100"
          footer={`${stats.activeProducts} actifs`}
        />
        <StatCard
          label="Catégories"
          value={stats.totalCategories}
          icon="ri-folder-line text-blue-600"
          iconClass="bg-blue-100"
          footer="Catégories actives"
        />
        <StatCard
          label="Chiffre d'affaires"
          value={`${stats.totalRevenue.toLocaleString('fr-FR')} FCFA`}
          icon="ri-money-dollar-circle-line text-green-600"
          iconClass="bg-green-100"
          footer={`${stats.totalOrders} commande(s)`}
        />
        <StatCard
          label="Clients"
          value={stats.totalCustomers}
          icon="ri-user-line text-purple-600"
          iconClass="bg-purple-100"
          footer="Ayant commandé sur 12 mois"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <RecentProducts products={stats.recentProducts} />
        <QuickActions />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <SalesChart data={stats.salesData} />
        <CategoryChart data={stats.categoryData} />
      </div>
    </div>
  );
}
