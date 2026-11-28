import { ReactNode, useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';
import { useErrorToast, useSuccessToast, useWarningToast } from './ui/Toast';
import NotificationBell from './NotificationBell';
import { useNotifications, NotificationData } from '@/hooks/useNotifications';

interface AdminLayoutProps {
  children: ReactNode;
  title?: string;
}

const adminNavItems = [
  { path: '/admin', icon: 'ri-home-5-line', label: 'Accueil' },
  { path: '/admin/sales', icon: 'ri-shopping-bag-line', label: 'Ventes' },
  { path: '/admin/inbox', icon: 'ri-inbox-line', label: 'Boîte de réception' },
];

const adminConfigItems = [
  { path: '/admin/payments', icon: 'ri-bank-card-line', label: 'Paiements' },
  { path: '/admin/catalog', icon: 'ri-shopping-cart-line', label: 'Catalogue' },
  { path: '/admin/categories', icon: 'ri-folder-line', label: 'Catégories' },
  { path: '/admin/customers', icon: 'ri-user-line', label: 'Clients' },
  { path: '/admin/promo-codes', icon: 'ri-coupon-line', label: 'Codes Promo' },
  { path: '/admin/marketing', icon: 'ri-mail-line', label: 'Marketing' },
  { path: '/admin/analytics', icon: 'ri-bar-chart-box-line', label: 'Analytique' },
];

export function AdminLayout({ children, title }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuthStore();
  const showErrorToast = useErrorToast();
  const showSuccessToast = useSuccessToast();
  const showWarningToast = useWarningToast();
  const { notifications } = useNotifications();
  const unreadCount = notifications.filter(n => !n.read).length;
  const previousNotificationsRef = useRef<NotificationData[]>([]);

  // Afficher un toast automatique quand une nouvelle commande arrive
  useEffect(() => {
    const currentNotificationIds = notifications.map(n => n.id);
    const previousNotificationIds = previousNotificationsRef.current.map(n => n.id);

    // Trouver les nouvelles notifications (pas dans les précédentes)
    const newNotifications = notifications.filter(
      n => !previousNotificationIds.includes(n.id)
    );

    // Afficher un toast pour chaque nouvelle notification de commande
    newNotifications.forEach(notification => {
      if (notification.type === 'order') {
        showWarningToast(`🛒 ${notification.message}`);
      } else if (notification.type === 'payment') {
        showSuccessToast(`💰 ${notification.message}`);
      }
    });

    // Mettre à jour la référence
    previousNotificationsRef.current = notifications;
  }, [notifications, showSuccessToast, showWarningToast]);


  const isActive = (path: string) => {
    if (path === '/admin') {
      return location.pathname === '/admin';
    }
    return location.pathname.startsWith(path);
  };

  const handleNavClick = (path: string) => {
    // Fermer le sidebar sur mobile après navigation
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const handleLogout = async () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      // Error silently ignored;
      showErrorToast('Erreur lors de la déconnexion');
    } finally {
      setShowLogoutConfirm(false);
    }
  };

  const navLink = (item: { path: string; icon: string; label: string }) => (
    <Link
      key={item.path}
      to={item.path}
      onClick={() => handleNavClick(item.path)}
      aria-current={isActive(item.path) ? 'page' : undefined}
      className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
        isActive(item.path) ? 'bg-gray-100 font-semibold text-gray-900' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
      }`}
    >
      <i className={`${item.icon} text-lg ${isActive(item.path) ? 'text-brand' : 'text-gray-400'}`} aria-hidden="true" />
      {item.label}
    </Link>
  );

  const initial = (user?.firstName?.[0] || user?.email?.[0] || 'A').toUpperCase();

  return (
    <div className="flex min-h-dvh bg-canvas">
      {/* Menu latéral */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-gray-200 bg-white transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <div className="flex h-16 items-center gap-2 px-5">
          <Link to="/admin" className="flex items-center gap-2">
            <img src="/logo.png" alt="IKIGAÏ Market" className="h-8 w-auto" />
          </Link>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">Admin</span>
        </div>

        <nav aria-label="Administration" className="flex-1 overflow-y-auto px-3 py-4">
          <div className="space-y-0.5">{adminNavItems.map(navLink)}</div>
          <p className="mb-2 mt-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Gestion</p>
          <div className="space-y-0.5">{adminConfigItems.map(navLink)}</div>
        </nav>

        <div className="space-y-0.5 border-t border-gray-100 p-3">
          <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900">
            <i className="ri-store-2-line text-lg text-gray-400" aria-hidden="true" />
            Voir la boutique
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-gray-600 hover:bg-red-50 hover:text-red-700"
          >
            <i className="ri-logout-box-r-line text-lg text-gray-400" aria-hidden="true" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Voile mobile */}
      <div
        className={`fixed inset-0 z-40 bg-gray-900/40 backdrop-blur-sm lg:hidden ${sidebarOpen ? 'block' : 'hidden'}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <div className="flex min-w-0 flex-1 flex-col lg:ml-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 bg-white/90 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-full text-gray-600 hover:bg-gray-100 lg:hidden"
              aria-label="Ouvrir le menu"
            >
              <i className="ri-menu-line text-xl" aria-hidden="true" />
            </button>
            {title && <h2 className="text-base font-semibold text-gray-900">{title}</h2>}
          </div>

          <div className="flex items-center gap-1.5">
            <NotificationBell />
            <Link
              to="/admin/settings"
              className="grid h-10 w-10 place-items-center rounded-full text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              aria-label="Paramètres"
            >
              <i className="ri-settings-3-line text-xl" aria-hidden="true" />
            </Link>
            <span className="ml-1 grid h-9 w-9 place-items-center rounded-full bg-gray-900 text-sm font-bold text-white" title={user?.email || user?.phone || ''}>
              {initial}
            </span>
          </div>
        </header>

        <main id="contenu" className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>

      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-gray-900/40 px-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="admin-logout-title">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-pop">
            <h3 id="admin-logout-title" className="text-lg font-bold">
              Se déconnecter ?
            </h3>
            <p className="mt-2 text-sm text-gray-600">Vous quitterez l’espace d’administration.</p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="h-11 flex-1 rounded-full bg-white text-sm font-semibold text-gray-900 ring-1 ring-gray-900/15 hover:ring-gray-900/40"
              >
                Annuler
              </button>
              <button type="button" onClick={confirmLogout} className="h-11 flex-1 rounded-full bg-gray-900 text-sm font-semibold text-white hover:bg-gray-800">
                Se déconnecter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminLayout;
