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

  return (
    <div className="h-screen bg-[#F5F5F7] flex">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 w-64 bg-white text-black flex flex-col transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 transition-transform duration-300 ease-in-out z-50`}>
        {/* Logo */}
        <div className="flex items-center justify-center p-3 border-b border-gray-200 min-h-[80px]">
          <Link to="/" className="flex items-center justify-center">
            <img
              src="https://static.readdy.ai/image/0df2c23a4109099c63bbdba8a25becb7/0b5aaf28075d7366cb3954e6583de55d.png"
              alt="IKIGAÏ Market"
              className="h-16 w-auto object-contain"
            />
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-2 overflow-y-auto scrollbar-hide">
          <style>{`
            .scrollbar-hide::-webkit-scrollbar {
              display: none;
            }
            .scrollbar-hide {
              -ms-overflow-style: none;
              scrollbar-width: none;
            }
          `}</style>
          {/* Main Nav */}
          <div className="space-y-1">
            {adminNavItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => handleNavClick(item.path)}
                className={`
                  flex items-center gap-3 px-3 py-2 rounded-lg text-sm
                  transition-colors whitespace-nowrap cursor-pointer
                  ${isActive(item.path)
                    ? 'bg-[#FE7C04] text-white font-medium'
                    : 'text-black hover:bg-gray-100 hover:text-[#FE7C04]'
                  }
                `}
              >
                <i className={`${item.icon} text-lg`}></i>
                {item.label}
              </Link>
            ))}
          </div>

          {/* Configuration Section - Items only */}
          <div className="mt-3">
            <div className="space-y-1">
              {adminConfigItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => handleNavClick(item.path)}
                  className={`
                    flex items-center gap-3 px-3 py-2 rounded-lg text-sm
                    transition-colors whitespace-nowrap cursor-pointer
                    ${isActive(item.path)
                      ? 'bg-[#FE7C04] text-white font-medium'
                      : 'text-black hover:bg-gray-100 hover:text-[#FE7C04]'
                    }
                  `}
                >
                  <i className={`${item.icon} text-lg`}></i>
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Déconnexion */}
          <div className="mt-auto pt-4 border-t border-gray-200">
            <button
              onClick={handleLogout}
              className="
                flex items-center gap-3 px-3 py-2 rounded-lg text-sm
                transition-colors whitespace-nowrap cursor-pointer
                w-full text-red-600 hover:bg-red-50 hover:text-red-700
              "
            >
              <i className="ri-logout-box-line text-lg"></i>
              Déconnexion
            </button>
          </div>
        </nav>

        </aside>

      {/* Overlay for mobile */}
      <div className={`fixed inset-0 bg-black bg-opacity-50 z-40 ${sidebarOpen ? 'block' : 'hidden'} lg:hidden`} onClick={() => setSidebarOpen(false)}></div>

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="bg-white border-b border-gray-200 px-8 py-4 shadow-sm z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Menu"
              >
                <i className="ri-menu-line text-xl text-gray-600"></i>
              </button>
              {title && <h2 className="text-xl font-bold text-gray-800">{title}</h2>}
            </div>

            <div className="flex items-center gap-4">
              <NotificationBell />
              <Link
                to="/admin/settings"
                className="w-10 h-10 flex items-center justify-center bg-[#FE7C04] hover:bg-[#e55a2b] rounded-lg transition-colors cursor-pointer"
                aria-label="Paramètres"
              >
                <i className="ri-settings-line text-xl text-white"></i>
              </Link>
              <div className="w-10 h-10 bg-[#FE7C04] rounded-full flex items-center justify-center text-white font-bold cursor-pointer">
                {user?.email?.[0].toUpperCase() || 'A'}
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 p-8 overflow-y-auto scrollbar-hide">
          {children}
        </div>
      </main>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 mx-4">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-logout-box-line text-3xl text-red-600"></i>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Confirmer la déconnexion</h3>
              <p className="text-gray-600 mb-6">
                Êtes-vous sûr de vouloir vous déconnecter de votre session administrateur ?
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  onClick={confirmLogout}
                  className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium cursor-pointer"
                >
                  Se déconnecter
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default AdminLayout;

