import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { Loader2, LogOut } from 'lucide-react';
import SEOHead from '../../components/SEOHead';
import CommonNavbar from '../../components/CommonNavbar';
import AccountSidebar, { type AccountTab } from './components/AccountSidebar';
import ProfileTab from './components/ProfileTab';
import Footer from '../home/components/Footer';
import OrdersTab from './components/OrdersTab';
import ReviewsTab from './components/ReviewsTab';
import FavoritesTab from './components/FavoritesTab';
import LogoutModal from './components/LogoutModal';


export default function AccountPage() {
  const { user, signOut, loading: authLoading, initialized } = useAuthStore();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AccountTab>('orders');
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Rediriger si non connecté
  useEffect(() => {
    // Essayez d'abord de récupérer l'utilisateur depuis le store, sinon depuis localStorage
    let currentUser = user;
    
    // Si user est null mais que initialized est false, attendre un peu
    if (!currentUser && !initialized) {
      return; // Attendre que l'initialisation soit terminée
    }
    
    // Si user est null, essayer depuis localStorage
    if (!currentUser) {
      try {
        const storedAuth = localStorage.getItem('auth-storage');
        if (storedAuth) {
          const parsed = JSON.parse(storedAuth);
          if (parsed.state?.user) {
            // Restaurer l'utilisateur depuis localStorage
            useAuthStore.getState().setUser(parsed.state.user);
            useAuthStore.getState().setTokens(parsed.state.accessToken, parsed.state.refreshToken);
            currentUser = parsed.state.user;
          }
        }
      } catch (e) {
        console.error('Error restoring user from localStorage:', e);
      }
    }
    
    if (initialized && !currentUser) {
      navigate('/login');
    }
  }, [user, initialized, navigate]);

  const handleLogout = async () => {
    try {
      await signOut();
      setShowLogoutModal(false);
      navigate('/');
    } catch (err) {
      console.error('Erreur de déconnexion:', err);
    }
  };

  if (authLoading) {
    return (
      <div className="grid min-h-dvh place-items-center" aria-busy="true">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" aria-label="Chargement" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
  const firstName = fullName.split(' ')[0];

  return (
    <>
      <SEOHead title="Mon compte - IKIGAÏ Market" description="Vos commandes, favoris et informations" />
      <CommonNavbar />

      <main id="contenu" className="site-container pt-6 sm:pt-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">{firstName ? `Bonjour ${firstName}` : 'Mon compte'}</h1>
            <p className="mt-2 text-gray-500">{user.phone || user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowLogoutModal(true)}
            aria-label="Se déconnecter"
            className="grid h-10 w-10 place-items-center rounded-full text-gray-500 ring-1 ring-gray-900/10 hover:text-gray-900 sm:hidden"
          >
            <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-8">
          <AccountSidebar activeTab={activeTab} onTabChange={setActiveTab} onLogout={() => setShowLogoutModal(true)} />
        </div>

        <div className="mt-8">
          {activeTab === 'orders' && <OrdersTab />}
          {activeTab === 'favorites' && <FavoritesTab />}
          {activeTab === 'reviews' && <ReviewsTab />}
          {activeTab === 'profile' && <ProfileTab profile={{ fullName, email: user.email || '', phone: user.phone || '' }} />}
        </div>
      </main>

      <Footer />

      {showLogoutModal && <LogoutModal onCancel={() => setShowLogoutModal(false)} onConfirm={handleLogout} />}
    </>
  );
}
