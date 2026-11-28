import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { useCartStore } from '../../store/useCartStore';
import { usePopup } from '@/hooks/usePopup';
import SEOHead from '../../components/SEOHead';
import CommonNavbar from '../../components/CommonNavbar';
import AccountSidebar, { type AccountTab } from './components/AccountSidebar';
import ProfileTab, { type ProfileData } from './components/ProfileTab';
import OrdersTab from './components/OrdersTab';
import ReviewsTab from './components/ReviewsTab';
import FavoritesTab from './components/FavoritesTab';
import SecurityTab from './components/SecurityTab';
import LogoutModal from './components/LogoutModal';

const EMPTY_PROFILE: ProfileData = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  postalCode: '',
  country: 'Sénégal',
};

export default function AccountPage() {
  const { user, signOut, loading: authLoading, initialized } = useAuthStore();
  const cartItemsCount = useCartStore((state) => state.getTotalItems());
  const { showInfo } = usePopup();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AccountTab>('profile');
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [profileData, setProfileData] = useState<ProfileData>(EMPTY_PROFILE);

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

  // Pré-remplir le profil depuis l'utilisateur connecté
  useEffect(() => {
    if (!user) return;
    const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
    const [firstName, ...lastNameParts] = fullName.split(' ');
    setProfileData({
      ...EMPTY_PROFILE,
      firstName: firstName || '',
      lastName: lastNameParts.join(' '),
      email: user.email || '',
      phone: user.phone || '',
    });
  }, [user]);

  const handleProfileChange = (field: keyof ProfileData, value: string) => {
    setProfileData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveProfile = () => {
    // TODO: brancher sur l'API quand l'endpoint de mise à jour du profil existera
    showInfo('Information', 'Fonctionnalité de mise à jour du profil en cours de développement');
  };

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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <i className="ri-loader-4-line text-4xl text-brand animate-spin"></i>
          <p className="mt-4 text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <>
      <SEOHead
        title="Mon Compte - Épicerie en ligne"
        description="Gérez votre compte et vos commandes"
        keywords="compte, profil, commandes, historique"
      />

      <div className="min-h-screen bg-gray-50">
        <CommonNavbar cartItemsCount={cartItemsCount} />

        <main className="pt-16 sm:pt-20 lg:pt-24 pb-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-gray-800 mb-2">Mon Compte</h1>
              <p className="text-gray-600">Gérez vos informations personnelles et vos commandes</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-1">
                <AccountSidebar
                  displayName={`${profileData.firstName} ${profileData.lastName}`.trim()}
                  email={profileData.email}
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  onLogout={() => setShowLogoutModal(true)}
                />
              </div>

              <div className="lg:col-span-3">
                {activeTab === 'profile' && (
                  <ProfileTab
                    profile={profileData}
                    saving={false}
                    onChange={handleProfileChange}
                    onSave={handleSaveProfile}
                  />
                )}
                {activeTab === 'orders' && <OrdersTab />}
                {activeTab === 'reviews' && <ReviewsTab />}
                {activeTab === 'favorites' && <FavoritesTab />}
                {activeTab === 'security' && <SecurityTab />}
              </div>
            </div>
          </div>
        </main>
      </div>

      {showLogoutModal && (
        <LogoutModal onCancel={() => setShowLogoutModal(false)} onConfirm={handleLogout} />
      )}
    </>
  );
}
