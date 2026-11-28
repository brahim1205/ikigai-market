import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';
import { usePopup } from '@/hooks/usePopup';
import { API_CONFIG } from '../../../lib/apiConfig';

const API_BASE = API_CONFIG.BASE_URL;

export default function AdminSettingsPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuthStore();
  const { showError, showSuccess, showInfo } = usePopup();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [settingsTab, setSettingsTab] = useState('profile');
  const [saving, setSaving] = useState(false);

  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
    country: 'France'
  });

  const [storeSettings, setStoreSettings] = useState({
    storeName: 'Ikigai Market',
    storeEmail: 'contact@ikigaimarket.com',
    storePhone: '+221 77 123 45 67',
    currency: 'FCFA',
    timezone: 'Africa/Dakar',
    maintenance: false,
    maintenanceMessage:
      'Le site est actuellement en mode maintenance. Nous revenons très bientôt.'
  });

  const [preferences, setPreferences] = useState({
    language: 'fr',
    notifications: {
      email: true,
      push: false,
      sms: false,
      orders: true,
      marketing: false
    },
    theme: 'light',
    dashboard: {
      defaultView: 'analytics',
      itemsPerPage: 20,
      autoRefresh: true
    }
  });

  // État pour afficher l'UI une fois les préférences chargées
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);

  const [paymentSettings, setPaymentSettings] = useState({
    stripeEnabled: true,
    paypalEnabled: false,
    bankTransferEnabled: true,
    cashEnabled: true,
    orangeMoneyEnabled: true,
    waveEnabled: true,
    stripePublicKey: '',
    stripeSecretKey: '',
    paypalClientId: ''
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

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

  const getAuthHeaders = () => {
    const token = useAuthStore.getState().accessToken;
    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  };

  const fetchSetting = async (key: string): Promise<string | null> => {
    const response = await fetch(`${API_BASE}/admin/settings/${key}`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) {
      return null;
    }
    const payload = await response.json();
    return payload?.data?.value ?? null;
  };

  const saveSetting = async (key: string, value: unknown, description: string, category: string) => {
    const response = await fetch(`${API_BASE}/admin/settings`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        key,
        value: JSON.stringify(value),
        description,
        category,
      }),
    });
    if (!response.ok) {
      throw new Error('Échec de sauvegarde');
    }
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
        country: 'France'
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
      const serverValue = await fetchSetting('payment_settings');
      const saved = serverValue || localStorage.getItem('paymentSettings');
      if (saved) {
        setPaymentSettings(JSON.parse(saved));
      }
    } catch (err) {
      console.error('Erreur lors du chargement des paramètres paiement:', err);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setProfileData(prev => ({ ...prev, [field]: value }));
  };

  const handleStoreChange = (field: string, value: any) => {
    setStoreSettings(prev => ({ ...prev, [field]: value }));
  };

  const handlePreferenceChange = (field: string, value: any) => {
    setPreferences(prev => ({ ...prev, [field]: value }));
  };

  const handlePaymentChange = (field: string, value: any) => {
    setPaymentSettings(prev => ({ ...prev, [field]: value }));
  };

  const handlePasswordChange = (field: string, value: string) => {
    setPasswordData(prev => ({ ...prev, [field]: value }));
  };

  const handleNotificationChange = (type: string, value: boolean) => {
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
      await saveSetting(
        'payment_settings',
        paymentSettings,
        'Paramètres de paiement admin',
        'payment'
      );
      localStorage.setItem('paymentSettings', JSON.stringify(paymentSettings));
      showSuccess('Succès', 'Paramètres de paiement sauvegardés');
    } catch (err) {
      localStorage.setItem('paymentSettings', JSON.stringify(paymentSettings));
      showError('Erreur', 'Sauvegarde backend échouée, sauvegarde locale effectuée');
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
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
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
          <i className="ri-loader-4-line text-4xl text-[#FE7C04] animate-spin"></i>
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
      <div className="bg-gradient-to-r from-[#FE7C04] to-[#E56D03] rounded-xl p-8 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Paramètres ⚙️</h1>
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
                    ? 'text-[#FE7C04] border-b-2 border-[#FE7C04] bg-orange-50'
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
            <div className="space-y-8">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-[#FE7C04] rounded-full flex items-center justify-center">
                  <i className="ri-user-line text-2xl text-white"></i>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-800">Informations Personnelles</h3>
                  <p className="text-gray-600">Gérez vos informations de profil administrateur</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Prénom</label>
                  <input
                    type="text"
                    value={profileData.firstName}
                    onChange={(e) => handleInputChange('firstName', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Nom</label>
                  <input
                    type="text"
                    value={profileData.lastName}
                    onChange={(e) => handleInputChange('lastName', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <input
                    type="email"
                    value={profileData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                    disabled
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Téléphone</label>
                  <input
                    type="tel"
                    value={profileData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-6 border-t border-gray-200">
                <button
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="px-8 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-medium cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  {saving ? (
                    <span className="flex items-center gap-2">
                      <i className="ri-loader-4-line animate-spin"></i>
                      Enregistrement...
                    </span>
                  ) : (
                    <>
                      <i className="ri-save-line mr-2"></i>
                      Enregistrer les modifications
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {settingsTab === 'store' && (
            <div className="space-y-8">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center">
                  <i className="ri-store-3-line text-2xl text-white"></i>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-800">Paramètres de la Boutique</h3>
                  <p className="text-gray-600">Configurez les informations générales de votre boutique</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Nom de la boutique</label>
                  <input
                    type="text"
                    value={storeSettings.storeName}
                    onChange={(e) => handleStoreChange('storeName', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Email de contact</label>
                  <input
                    type="email"
                    value={storeSettings.storeEmail}
                    onChange={(e) => handleStoreChange('storeEmail', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Téléphone</label>
                  <input
                    type="tel"
                    value={storeSettings.storePhone}
                    onChange={(e) => handleStoreChange('storePhone', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Devise</label>
                  <select
                    value={storeSettings.currency}
                    onChange={(e) => handleStoreChange('currency', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                  >
                    <option value="FCFA">FCFA (Franc CFA)</option>
                    <option value="EUR">EUR (Euro)</option>
                    <option value="USD">USD (Dollar)</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Fuseau horaire</label>
                  <select
                    value={storeSettings.timezone}
                    onChange={(e) => handleStoreChange('timezone', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                  >
                    <option value="Africa/Dakar">Africa/Dakar (GMT+0)</option>
                    <option value="Europe/Paris">Europe/Paris (GMT+1)</option>
                    <option value="America/New_York">America/New_York (GMT-5)</option>
                  </select>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <i className="ri-tools-line text-xl text-yellow-600"></i>
                    <div>
                      <p className="text-sm font-medium text-yellow-800">Mode maintenance</p>
                      <p className="text-xs text-yellow-700">Affiche temporairement un message aux visiteurs du site public</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={storeSettings.maintenance}
                      onChange={(e) => handleStoreChange('maintenance', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-yellow-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-yellow-500"></div>
                  </label>
                </div>
                <div className="mt-4 space-y-2">
                  <label className="block text-sm font-medium text-yellow-800">Message affiché aux visiteurs</label>
                  <textarea
                    value={storeSettings.maintenanceMessage}
                    onChange={(e) => handleStoreChange('maintenanceMessage', e.target.value)}
                    rows={3}
                    className="w-full px-4 py-3 border border-yellow-200 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-transparent text-sm text-gray-800"
                    placeholder="Le site est actuellement en mode maintenance. Nous revenons très bientôt."
                  />
                </div>
              </div>

              <div className="flex justify-end pt-6 border-t border-gray-200">
                <button
                  onClick={handleSaveStore}
                  className="px-8 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-medium cursor-pointer whitespace-nowrap"
                >
                  <i className="ri-save-line mr-2"></i>
                  Sauvegarder les paramètres
                </button>
              </div>
            </div>
          )}

          {settingsTab === 'payments' && (
            <div className="space-y-8">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center">
                  <i className="ri-money-dollar-circle-line text-2xl text-white"></i>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-800">Paramètres de Paiement</h3>
                  <p className="text-gray-600">Configurez vos méthodes de paiement et passerelles</p>
                </div>
              </div>

              <div className="space-y-6">
                {/* Stripe */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                        <i className="ri-stripe-line text-white"></i>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800">Stripe</h4>
                        <p className="text-sm text-gray-600">Paiements par carte bancaire</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={paymentSettings.stripeEnabled}
                        onChange={(e) => handlePaymentChange('stripeEnabled', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
                    </label>
                  </div>
                  {paymentSettings.stripeEnabled && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700">Clé publique</label>
                        <input
                          type="password"
                          value={paymentSettings.stripePublicKey}
                          onChange={(e) => handlePaymentChange('stripePublicKey', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                          placeholder="pk_test_..."
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700">Clé secrète</label>
                        <input
                          type="password"
                          value={paymentSettings.stripeSecretKey}
                          onChange={(e) => handlePaymentChange('stripeSecretKey', e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                          placeholder="sk_test_..."
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* PayPal */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                        <i className="ri-paypal-line text-white"></i>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800">PayPal</h4>
                        <p className="text-sm text-gray-600">Paiements via PayPal</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={paymentSettings.paypalEnabled}
                        onChange={(e) => handlePaymentChange('paypalEnabled', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                  {paymentSettings.paypalEnabled && (
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">Client ID</label>
                      <input
                        type="text"
                        value={paymentSettings.paypalClientId}
                        onChange={(e) => handlePaymentChange('paypalClientId', e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent text-sm"
                        placeholder="AZ..."
                      />
                    </div>
                  )}
                </div>

                {/* Virement bancaire */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center">
                        <i className="ri-bank-line text-white"></i>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800">Virement bancaire</h4>
                        <p className="text-sm text-gray-600">Paiements par virement bancaire</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={paymentSettings.bankTransferEnabled}
                        onChange={(e) => handlePaymentChange('bankTransferEnabled', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                    </label>
                  </div>
                </div>

                {/* Espèces */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center">
                        <i className="ri-money-dollar-circle-line text-white"></i>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800">Espèces</h4>
                        <p className="text-sm text-gray-600">Paiement à la livraison</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={paymentSettings.cashEnabled}
                        onChange={(e) => handlePaymentChange('cashEnabled', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-yellow-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-yellow-500"></div>
                    </label>
                  </div>
                </div>

                {/* Orange Money */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
                        <i className="ri-mobile-line text-white"></i>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800">Orange Money</h4>
                        <p className="text-sm text-gray-600">Paiement mobile Orange</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={paymentSettings.orangeMoneyEnabled}
                        onChange={(e) => handlePaymentChange('orangeMoneyEnabled', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500"></div>
                    </label>
                  </div>
                </div>

                {/* Wave */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                        <i className="ri-pay-fill text-white"></i>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800">Wave</h4>
                        <p className="text-sm text-gray-600">Paiement mobile Wave</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={paymentSettings.waveEnabled}
                        onChange={(e) => handlePaymentChange('waveEnabled', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-500"></div>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-6 border-t border-gray-200">
                <button
                  onClick={handleSavePayments}
                  className="px-8 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-medium cursor-pointer whitespace-nowrap"
                >
                  <i className="ri-save-line mr-2"></i>
                  Sauvegarder les paramètres
                </button>
              </div>
            </div>
          )}

          {settingsTab === 'preferences' && (
            <div className="space-y-8">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-purple-500 rounded-full flex items-center justify-center">
                  <i className="ri-settings-2-line text-2xl text-white"></i>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-800">Préférences</h3>
                  <p className="text-gray-600">Personnalisez votre expérience d'administration</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Langue</label>
                    <select
                      value={preferences.language}
                      onChange={(e) => handlePreferenceChange('language', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                    >
                      <option value="fr">Français</option>
                      <option value="en">English</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Thème</label>
                    <select
                      value={preferences.theme}
                      onChange={(e) => handlePreferenceChange('theme', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                    >
                      <option value="light">Clair</option>
                      <option value="dark">Sombre</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Vue par défaut</label>
                    <select
                      value={preferences.dashboard.defaultView}
                      onChange={(e) => handlePreferenceChange('dashboard', { ...preferences.dashboard, defaultView: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                    >
                      <option value="analytics">Analyses</option>
                      <option value="orders">Commandes</option>
                      <option value="products">Produits</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-800">Notifications</h4>
                    {[
                      { key: 'email', label: 'Email', icon: 'ri-mail-line' },
                      { key: 'push', label: 'Notifications push', icon: 'ri-notification-line' },
                      { key: 'sms', label: 'SMS', icon: 'ri-phone-line' },
                      { key: 'orders', label: 'Nouvelles commandes', icon: 'ri-shopping-bag-line' },
                      { key: 'marketing', label: 'Campagnes marketing', icon: 'ri-megaphone-line' }
                    ].map((notif) => (
                      <div key={notif.key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <i className={`${notif.icon} text-gray-600`}></i>
                          <span className="text-sm font-medium text-gray-700">{notif.label}</span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={preferences.notifications[notif.key as keyof typeof preferences.notifications]}
                            onChange={(e) => handleNotificationChange(notif.key, e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#FE7C04]/25 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#FE7C04]"></div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-6 border-t border-gray-200">
                <button
                  onClick={handleSavePreferences}
                  className="px-8 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-medium cursor-pointer whitespace-nowrap"
                >
                  <i className="ri-save-line mr-2"></i>
                  Sauvegarder les préférences
                </button>
              </div>
            </div>
          )}

          {settingsTab === 'security' && (
            <div className="space-y-8">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center">
                  <i className="ri-lock-line text-2xl text-white"></i>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-800">Sécurité</h3>
                  <p className="text-gray-600">Protégez votre compte administrateur</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4">Changer le mot de passe</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">Mot de passe actuel</label>
                      <input
                        type="password"
                        value={passwordData.currentPassword}
                        onChange={(e) => handlePasswordChange('currentPassword', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                        placeholder="••••••••"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">Nouveau mot de passe</label>
                      <input
                        type="password"
                        value={passwordData.newPassword}
                        onChange={(e) => handlePasswordChange('newPassword', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                        placeholder="••••••••"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">Confirmer</label>
                      <input
                        type="password"
                        value={passwordData.confirmPassword}
                        onChange={(e) => handlePasswordChange('confirmPassword', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end mt-4">
                    <button
                      onClick={handleChangePassword}
                      disabled={saving}
                      className="px-6 py-2 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-medium cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      {saving ? (
                        <span className="flex items-center gap-2">
                          <i className="ri-loader-4-line animate-spin"></i>
                          Mise à jour...
                        </span>
                      ) : (
                        <>
                          <i className="ri-lock-line mr-2"></i>
                          Mettre à jour le mot de passe
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                        <i className="ri-shield-check-line text-xl text-white"></i>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800">Authentification à deux facteurs</h4>
                        <p className="text-sm text-gray-600">Ajoutez une couche de sécurité supplémentaire</p>
                      </div>
                    </div>
                    <button className="px-6 py-2 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors cursor-pointer whitespace-nowrap text-sm font-medium">
                      Activer
                    </button>
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                        <i className="ri-history-line text-xl text-white"></i>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800">Historique des connexions</h4>
                        <p className="text-sm text-gray-600">Consultez vos dernières sessions</p>
                      </div>
                    </div>
                    <button className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer whitespace-nowrap text-sm font-medium">
                      Voir l'historique
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
