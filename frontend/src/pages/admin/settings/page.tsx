import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';
import { usePopup } from '@/hooks/usePopup';
import { apiRequest } from '../../../lib/apiClient';
import ProfileSettingsTab from './components/ProfileSettingsTab';
import StoreSettingsTab from './components/StoreSettingsTab';
import PaymentSettingsTab from './components/PaymentSettingsTab';
import PreferencesSettingsTab from './components/PreferencesSettingsTab';
import SecuritySettingsTab from './components/SecuritySettingsTab';
import {
  DEFAULT_PAYMENT_TOGGLES,
  DEFAULT_PREFERENCES,
  DEFAULT_PROFILE,
  DEFAULT_STORE_SETTINGS,
  EMPTY_PASSWORD,
  pickPaymentToggles,
  type AdminPreferences,
  type PasswordData,
  type PaymentToggles,
  type ProfileData,
  type StoreSettings,
} from './settingsTypes';



export default function AdminSettingsPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuthStore();
  const { showError, showSuccess, showInfo } = usePopup();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [settingsTab, setSettingsTab] = useState('profile');
  const [saving, setSaving] = useState(false);

  const [profileData, setProfileData] = useState<ProfileData>(DEFAULT_PROFILE);

  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);

  const [preferences, setPreferences] = useState<AdminPreferences>(DEFAULT_PREFERENCES);

  // État pour afficher l'UI une fois les préférences chargées
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);

  const [paymentSettings, setPaymentSettings] = useState<PaymentToggles>(DEFAULT_PAYMENT_TOGGLES);

  const [passwordData, setPasswordData] = useState<PasswordData>(EMPTY_PASSWORD);

  // Vérifier si l'utilisateur est admin
  useEffect(() => {
    const checkAdmin = async () => {
      if (!user) {
        navigate('/login');
        return;
      }

      try {
        // Vérification frontend uniquement - utiliser le rôle du user depuis le store
        if (user.role !== 'admin') {
          showError('Accès refusé', "Vous n'êtes pas administrateur");
          navigate('/');
          return;
        }

        setIsAdmin(true);
        setLoading(false);
      } catch (err) {
        console.error('Erreur:', err);
        navigate('/');
      }
    };

    if (!authLoading) {
      checkAdmin();
    }
  }, [user, authLoading, navigate]);

  // Charger les données
  useEffect(() => {
    if (user && isAdmin) {
      loadProfile();
      loadPreferences();
      loadStoreSettings();
      loadPaymentSettings();
    }
  }, [user, isAdmin]);

  // Client partagé : cookie de session, CSRF et rafraîchissement du token
  const fetchSetting = async (key: string): Promise<string | null> => {
    try {
      const payload = await apiRequest<{ data?: { value?: string } }>(`/admin/settings/${key}`);
      return payload?.data?.value ?? null;
    } catch {
      return null;
    }
  };

  const saveSetting = async (key: string, value: unknown, description: string, category: string) => {
    await apiRequest('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ key, value: JSON.stringify(value), description, category }),
    });
  };

  const loadProfile = async () => {
    if (!user) return;

    try {
      const fullName = user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : '';
      const [firstName, ...lastNameParts] = fullName.split(' ');

      setProfileData({
        firstName: firstName || '',
        lastName: lastNameParts.join(' ') || '',
        email: user.email || '',
        phone: user.phone || '',
        address: '',
        city: '',
        postalCode: '',
        country: 'Sénégal'
      });
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  const loadPreferences = async () => {
    try {
      const serverValue = await fetchSetting('admin_preferences');
      const saved = serverValue || localStorage.getItem('adminPreferences');
      if (saved) {
        const parsed = JSON.parse(saved);
        setPreferences(prev => ({
          ...prev,
          ...parsed,
          notifications: { ...prev.notifications, ...parsed.notifications },
          dashboard: { ...prev.dashboard, ...parsed.dashboard }
        }));
      }
    } catch (err) {
      console.error('Erreur lors du chargement des préférences:', err);
    } finally {
      setPreferencesLoaded(true);
    }
  };

  const loadStoreSettings = async () => {
    try {
      const serverValue = await fetchSetting('store_settings');
      const saved = serverValue || localStorage.getItem('storeSettings');
      if (saved) {
        const parsed = JSON.parse(saved);
        setStoreSettings(prev => ({ ...prev, ...parsed }));
      }
    } catch (err) {
      console.error('Erreur lors du chargement des paramètres boutique:', err);
    }
  };

  const loadPaymentSettings = async () => {
    try {
      // Nettoyage des anciennes données locales (pouvaient contenir des clés API)
      localStorage.removeItem('paymentSettings');
      const serverValue = await fetchSetting('payment_settings');
      if (serverValue) {
        setPaymentSettings(pickPaymentToggles(JSON.parse(serverValue)));
      }
    } catch (err) {
      console.error('Erreur lors du chargement des paramètres paiement:', err);
    }
  };

  const handleInputChange = (field: keyof ProfileData, value: string) => {
    setProfileData(prev => ({ ...prev, [field]: value }));
  };

  const handleStoreChange = <K extends keyof StoreSettings>(field: K, value: StoreSettings[K]) => {
    setStoreSettings(prev => ({ ...prev, [field]: value }));
  };

  const handlePreferenceChange = <K extends keyof AdminPreferences>(field: K, value: AdminPreferences[K]) => {
    setPreferences(prev => ({ ...prev, [field]: value }));
  };

  const handlePaymentChange = (field: keyof PaymentToggles, value: boolean) => {
    setPaymentSettings(prev => ({ ...prev, [field]: value }));
  };

  const handlePasswordChange = (field: keyof PasswordData, value: string) => {
    setPasswordData(prev => ({ ...prev, [field]: value }));
  };

  const handleNotificationChange = (type: keyof AdminPreferences['notifications'], value: boolean) => {
    setPreferences(prev => ({
      ...prev,
      notifications: { ...prev.notifications, [type]: value }
    }));
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      showInfo('Information', 'Mise à jour profil backend non implémentée pour le moment.');
    } catch (err: any) {
      console.error('Erreur:', err);
      showError('Erreur', 'Erreur lors de la mise à jour du profil');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStore = async () => {
    try {
      await saveSetting(
        'store_settings',
        storeSettings,
        'Paramètres boutique administrateur',
        'store'
      );
      localStorage.setItem('storeSettings', JSON.stringify(storeSettings));
      showSuccess('Succès', 'Paramètres boutique sauvegardés');
    } catch (err) {
      localStorage.setItem('storeSettings', JSON.stringify(storeSettings));
      showError('Erreur', 'Sauvegarde backend échouée, sauvegarde locale effectuée');
    }
  };

  const handleSavePreferences = async () => {
    try {
      await saveSetting(
        'admin_preferences',
        preferences,
        'Préférences admin UI',
        'preferences'
      );
      localStorage.setItem('adminPreferences', JSON.stringify(preferences));
      showSuccess('Succès', 'Préférences sauvegardées');
    } catch (err) {
      localStorage.setItem('adminPreferences', JSON.stringify(preferences));
      showError('Erreur', 'Sauvegarde backend échouée, sauvegarde locale effectuée');
    }
  };

  const handleSavePayments = async () => {
    try {
      // N'enregistre que les booléens : écrase d'éventuelles anciennes clés API stockées
      await saveSetting(
        'payment_settings',
        pickPaymentToggles(paymentSettings),
        'Paramètres de paiement admin',
        'payment'
      );
      showSuccess('Succès', 'Paramètres de paiement sauvegardés');
    } catch (err) {
      console.error('Erreur sauvegarde paramètres paiement:', err);
      showError('Erreur', 'Impossible de sauvegarder les paramètres de paiement');
    }
  };

  const handleChangePassword = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      showError('Erreur', 'Les mots de passe ne correspondent pas');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      showError('Erreur', 'Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    setSaving(true);
    try {
      showInfo('Information', 'Changement de mot de passe backend non implémenté pour le moment.');
      setPasswordData(EMPTY_PASSWORD);
    } catch (err: any) {
      console.error('Erreur:', err);
      showError('Erreur', 'Erreur lors de la mise à jour du mot de passe');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading || !preferencesLoaded) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center">
        <div className="text-center">
          <i className="ri-loader-4-line text-4xl text-brand animate-spin"></i>
          <p className="mt-4 text-gray-600 text-sm">Chargement des paramètres...</p>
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
      <div className="bg-gradient-to-r from-brand to-brand-hover rounded-xl p-8 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Paramètres</h1>
            <p className="text-orange-100 text-lg">Configurez votre boutique et vos préférences</p>
          </div>
          <div className="hidden md:block">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
              <i className="ri-settings-3-line text-4xl text-white"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation des onglets */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="border-b border-gray-200">
          <nav className="flex flex-wrap">
            {[
              { id: 'profile', label: 'Profil', icon: 'ri-user-settings-line' },
              { id: 'store', label: 'Boutique', icon: 'ri-store-3-line' },
              { id: 'payments', label: 'Paiements', icon: 'ri-money-dollar-circle-line' },
              { id: 'preferences', label: 'Préférences', icon: 'ri-settings-2-line' },
              { id: 'security', label: 'Sécurité', icon: 'ri-lock-line' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSettingsTab(tab.id)}
                className={`flex-1 min-w-0 px-4 py-4 text-center font-medium transition-colors ${
                  settingsTab === tab.id
                    ? 'text-brand border-b-2 border-brand bg-orange-50'
                    : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                }`}
              >
                <i className={`${tab.icon} mr-2 text-lg`}></i>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Contenu des onglets */}
        <div className="p-6">
          {settingsTab === 'profile' && (
            <ProfileSettingsTab profile={profileData} saving={saving} onChange={handleInputChange} onSave={handleSaveProfile} />
          )}

          {settingsTab === 'store' && (
            <StoreSettingsTab settings={storeSettings} onChange={handleStoreChange} onSave={handleSaveStore} />
          )}

          {settingsTab === 'payments' && (
            <PaymentSettingsTab settings={paymentSettings} onChange={handlePaymentChange} onSave={handleSavePayments} />
          )}

          {settingsTab === 'preferences' && (
            <PreferencesSettingsTab preferences={preferences} onChange={handlePreferenceChange} onNotificationChange={handleNotificationChange} onSave={handleSavePreferences} />
          )}

          {settingsTab === 'security' && (
            <SecuritySettingsTab passwordData={passwordData} saving={saving} onChange={handlePasswordChange} onSave={handleChangePassword} />
          )}

        </div>
      </div>
    </div>
  );
}
