import { ReactNode, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';
import { useErrorToast } from './ui/Toast';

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


  const isActive = (path: string) => {
    if (path === '/admin') {
      return location.pathname === '/admin';
    }
    return location.pathname.startsWith(path);
  };

  const handleLogout = async () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
      showErrorToast('Erreur lors de la déconnexion');
    } finally {
      setShowLogoutConfirm(false);
    }
  };

  return (
    <div className="h-screen bg-[#F5F5F7] flex overflow-hidden">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 w-64 bg-white text-black flex flex-col transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 transition-transform duration-300 ease-in-out z-50`}>
        {/* Logo */}
        <div className="flex items-center justify-center p-6 border-b border-gray-200 min-h-[120px]">
          <Link to="/" className="flex items-center justify-center">
            <img
              src="https://static.readdy.ai/image/0df2c23a4109099c63bbdba8a25becb7/0b5aaf28075d7366cb3954e6583de55d.png"
              alt="IKIGAÏ Market"
              className="h-28 w-auto object-contain"
            />
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4">
          {/* Main Nav */}
          <div className="space-y-1">
            {adminNavItems.map((item) => (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`
                  w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm
                  transition-colors cursor-pointer whitespace-nowrap
                  ${isActive(item.path)
                    ? 'bg-[#FE7C04] text-white font-medium'
                    : 'text-black hover:bg-gray-100 hover:text-[#FE7C04]'
                  }
                `}
              >
                <i className={`${item.icon} text-lg`}></i>
                {item.label}
              </button>
            ))}
          </div>

          {/* Configuration Section */}
          <div className="mt-8">
            <h3 className="px-4 text-xs font-semibold text-gray-600 uppercase mb-3">
              Configuration
            </h3>
            <div className="space-y-1">
              {adminConfigItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={`
                    w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm
                    transition-colors cursor-pointer whitespace-nowrap
                    ${isActive(item.path)
                      ? 'bg-[#FE7C04] text-white font-medium'
                      : 'text-black hover:bg-gray-100 hover:text-[#FE7C04]'
                    }
                  `}
                >
                  <i className={`${item.icon} text-lg`}></i>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 space-y-2">
          <button
            onClick={() => navigate('/admin/settings')}
            className={`
              w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm
              transition-colors cursor-pointer whitespace-nowrap
              ${isActive('/admin/settings')
                ? 'bg-[#FE7C04] text-white font-medium'
                : 'text-black hover:bg-gray-100 hover:text-[#FE7C04]'
              }
            `}
          >
            <i className="ri-settings-line text-xl"></i>
            Paramètres
          </button>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm
              transition-colors cursor-pointer whitespace-nowrap
              text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            <i className="ri-logout-box-line text-xl"></i>
            Déconnexion
          </button>
        </div>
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
              <button
                className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Notifications"
              >
                <i className="ri-notification-3-line text-xl text-gray-600"></i>
              </button>
              <button
                className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Aide"
              >
                <i className="ri-question-line text-xl text-gray-600"></i>
              </button>
              <div className="w-10 h-10 bg-[#FE7C04] rounded-full flex items-center justify-center text-white font-bold cursor-pointer">
                {user?.email?.[0].toUpperCase() || 'A'}
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 p-8 overflow-y-auto">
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

