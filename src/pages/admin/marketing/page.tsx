import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore as useAuth } from 'store/useAuthStore';
import { getMarketingService, Campaign, HomePromoConfig } from '../../../services/marketingService';
import { usePopup } from '../../../hooks/usePopup';
import { apiRequest } from '../../../lib/apiClient';

const defaultHomePromoConfig: HomePromoConfig = {
  description: '',
  discount: '',
  oldPrice: '',
  newPrice: '',
  code: '',
  ctaLabel: 'Voir l’offre',
};

function parseHomePromoConfig(content?: string): HomePromoConfig {
  if (!content) {
    return defaultHomePromoConfig;
  }

  try {
    const parsed = JSON.parse(content);
    if (parsed && typeof parsed === 'object') {
      return {
        ...defaultHomePromoConfig,
        ...parsed,
      };
    }
  } catch {
    return {
      ...defaultHomePromoConfig,
      description: content,
    };
  }

  return defaultHomePromoConfig;
}

function buildCampaignPayload(campaign: {
  name: string;
  type: Campaign['type'];
  status?: Campaign['status'];
  target_audience: Campaign['target_audience'];
  subject?: string;
  content?: string;
  link_url?: string;
  scheduled_at?: string;
  home_promo_config?: HomePromoConfig;
}) {
  const isHomePromo = campaign.target_audience === 'home_promo';

  return {
    name: campaign.name,
    type: campaign.type,
    status: campaign.status,
    target_audience: campaign.target_audience,
    subject: campaign.subject,
    content: isHomePromo
      ? JSON.stringify({
          ...defaultHomePromoConfig,
          ...campaign.home_promo_config,
        })
      : campaign.content,
    link_url: campaign.link_url,
    scheduled_at: campaign.scheduled_at || undefined,
  };
}

interface NewsletterSubscriber {
  id: string;
  email: string;
  source?: string | null;
  is_active: boolean;
  subscribed_at: string;
}

export default function AdminMarketingPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { showError, showSuccess, showConfirm } = usePopup();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [newCampaign, setNewCampaign] = useState({
    name: '',
    type: 'email' as Campaign['type'],
    status: 'draft' as Campaign['status'],
    target_audience: 'all' as Campaign['target_audience'],
    subject: '',
    content: '',
    link_url: '',
    scheduled_at: '',
    home_promo_config: defaultHomePromoConfig,
  });

  // Vérifier si l'utilisateur est admin
  useEffect(() => {
    const checkAdmin = async () => {
      if (!user) {
        navigate('/login');
        return;
      }

      try {
        // Vérifier si l'utilisateur a le rôle admin
        if (user.role !== 'admin') {
          showError('Accès refusé', 'Vous n\'êtes pas administrateur');
          navigate('/');
          return;
        }
        setIsAdmin(true);
      } catch (error) {
        // Error silently ignored;
        navigate('/');
      }
    };

    if (!authLoading) {
      checkAdmin();
    }
  }, [user, authLoading, navigate]);

  // Charger les campagnes
  const loadCampaigns = async () => {
    try {
      setLoading(true);

      const marketingService = getMarketingService();
      const response = await marketingService.getCampaigns({
        page: 1,
        limit: 50,
        status: statusFilter !== 'all' ? statusFilter : undefined
      });

      setCampaigns(response.data);
    } catch (error) {
      // Error silently ignored;
      showError('Erreur de chargement', 'Impossible de charger les campagnes marketing');
      // Fallback vers des données vides en cas d'erreur
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  };

  const loadSubscribers = async () => {
    try {
      const response: any = await apiRequest('/newsletter/subscribers');
      setSubscribers(response?.data?.subscribers || []);
    } catch {
      setSubscribers([]);
    }
  };

  // Charger les données au montage
  useEffect(() => {
    if (isAdmin) {
      loadCampaigns();
      loadSubscribers();
    }
  }, [isAdmin, statusFilter]);

  const filteredCampaigns = (campaigns || []).filter(campaign => {
    const matchesSearch = campaign.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || campaign.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreateCampaign = async () => {
    if (!newCampaign.name.trim()) {
      showError('Erreur', 'Le nom de la campagne est requis');
      return;
    }

    if (newCampaign.target_audience === 'home_promo') {
      if (!newCampaign.subject.trim()) {
        showError('Erreur', 'Le titre de la bande promo est requis');
        return;
      }

      if (!newCampaign.scheduled_at) {
        showError('Erreur', 'La date de fin de la promotion est requise');
        return;
      }
    }

    try {
      const marketingService = getMarketingService();
      await marketingService.createCampaign(buildCampaignPayload(newCampaign));

      // Recharger les campagnes après création
      await loadCampaigns();

      // Réinitialiser le formulaire
      setNewCampaign({
        name: '',
        type: 'email',
        status: 'draft',
        target_audience: 'all',
        subject: '',
        content: '',
        link_url: '',
        scheduled_at: '',
        home_promo_config: defaultHomePromoConfig,
      });
      setShowCreateModal(false);
      showSuccess('Succès', 'Campagne créée avec succès');
    } catch (error) {
      // Error silently ignored;
      showError('Erreur de création', 'Impossible de créer la campagne');
    }
  };

  const handleEditCampaign = async () => {
    if (!editingCampaign) return;

    if (editingCampaign.target_audience === 'home_promo') {
      if (!(editingCampaign.subject || '').trim()) {
        showError('Erreur', 'Le titre de la bande promo est requis');
        return;
      }

      if (!editingCampaign.scheduled_at) {
        showError('Erreur', 'La date de fin de la promotion est requise');
        return;
      }
    }

    try {
      const marketingService = getMarketingService();
      await marketingService.updateCampaign(
        editingCampaign.id,
        buildCampaignPayload(editingCampaign)
      );

      await loadCampaigns();
      setShowEditModal(false);
      setEditingCampaign(null);
      showSuccess('Succès', 'Campagne modifiée avec succès');
    } catch (error) {
      // Error silently ignored;
      showError('Erreur de modification', 'Impossible de modifier la campagne');
    }
  };

  const handleDeleteCampaign = async (campaignId: string) => {
    showConfirm(
      'Supprimer la campagne',
      'Êtes-vous sûr de vouloir supprimer cette campagne ?',
      async () => {
        try {
          const marketingService = getMarketingService();
          await marketingService.deleteCampaign(campaignId);
          await loadCampaigns();
          showSuccess('Succès', 'Campagne supprimée avec succès');
        } catch (error) {
          // Error silently ignored;
          showError('Erreur de suppression', 'Impossible de supprimer la campagne');
        }
      }
    );
  };

  const handleDuplicateCampaign = async (campaign: Campaign) => {
    try {
      const marketingService = getMarketingService();
      await marketingService.createCampaign(
        buildCampaignPayload({
          ...campaign,
          name: `${campaign.name} (Copie)`,
          home_promo_config:
            campaign.target_audience === 'home_promo'
              ? parseHomePromoConfig(campaign.content)
              : campaign.home_promo_config,
        })
      );

      await loadCampaigns();
      showSuccess('Succès', 'Campagne dupliquée avec succès');
    } catch (error) {
      // Error silently ignored;
      showError('Erreur de duplication', 'Impossible de dupliquer la campagne');
    }
  };

  const handleSendCampaign = async (campaignId: string) => {
    showConfirm(
      'Envoyer la campagne',
      'Êtes-vous sûr de vouloir envoyer cette campagne ? Cette action est irréversible.',
      async () => {
        try {
          const marketingService = getMarketingService();
          await marketingService.sendCampaign(campaignId);
          await loadCampaigns();
          showSuccess('Succès', 'Campagne envoyée avec succès');
        } catch (error) {
          // Error silently ignored;
          showError('Erreur d\'envoi', 'Impossible d\'envoyer la campagne');
        }
      },
      undefined,
      'Envoyer',
      'Annuler'
    );
  };

  const openEditModal = (campaign: Campaign) => {
    setEditingCampaign({
      ...campaign,
      link_url: campaign.link_url || '',
      scheduled_at: campaign.scheduled_at
        ? new Date(campaign.scheduled_at).toISOString().slice(0, 16)
        : '',
      home_promo_config:
        campaign.target_audience === 'home_promo'
          ? parseHomePromoConfig(campaign.content)
          : campaign.home_promo_config,
    });
    setShowEditModal(true);
  };

  const resetNewCampaign = () => {
    setNewCampaign({
      name: '',
      type: 'email',
      status: 'draft',
      target_audience: 'all',
      subject: '',
      content: '',
      link_url: '',
      scheduled_at: '',
      home_promo_config: defaultHomePromoConfig,
    });
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-500 to-red-600 rounded-xl p-6 mb-6 text-white">
        <h1 className="text-3xl font-bold mb-2">Marketing 📢</h1>
        <p className="text-orange-100 text-lg">Gérez vos campagnes marketing et communications</p>
      </div>

      {/* Métriques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total campagnes</p>
              <p className="text-2xl font-bold text-gray-900">{campaigns.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="ri-mail-line text-2xl text-blue-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Campagnes actives</p>
              <p className="text-2xl font-bold text-gray-900">{campaigns.filter(c => c.status === 'sent').length}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <i className="ri-play-circle-line text-2xl text-green-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Brouillons</p>
              <p className="text-2xl font-bold text-gray-900">{campaigns.filter(c => c.status === 'draft').length}</p>
            </div>
            <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
              <i className="ri-edit-line text-2xl text-gray-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Taux d'ouverture moyen</p>
              <p className="text-2xl font-bold text-gray-900">
                {campaigns.filter(c => c.sent_count > 0).length > 0
                  ? Math.round(campaigns.filter(c => c.sent_count > 0).reduce((sum, c) => sum + (c.opened_count / c.sent_count), 0) / campaigns.filter(c => c.sent_count > 0).length * 100)
                  : 0}%
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <i className="ri-bar-chart-line text-2xl text-purple-600"></i>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Abonnés newsletter</h3>
            <p className="text-sm text-gray-500">
              Emails collectés depuis le popup d’abonnement de la page d’accueil.
            </p>
          </div>
          <div className="rounded-xl bg-orange-50 px-4 py-2 text-right">
            <p className="text-xs uppercase tracking-[0.14em] text-orange-500">Total</p>
            <p className="text-2xl font-bold text-orange-600">{subscribers.length}</p>
          </div>
        </div>

        {subscribers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 px-4 py-6 text-sm text-gray-500">
            Aucun abonnement newsletter pour le moment.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Source</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Statut</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Inscrit le</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {subscribers.map((subscriber) => (
                  <tr key={subscriber.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{subscriber.email}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{subscriber.source || 'home_popup'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          subscriber.is_active
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {subscriber.is_active ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(subscriber.subscribed_at).toLocaleString('fr-FR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Filtres et recherche */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Rechercher une campagne..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="md:w-48">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Tous les statuts</option>
              <option value="draft">Brouillon</option>
              <option value="scheduled">Programmée</option>
              <option value="sent">Envoyée</option>
              <option value="cancelled">Annulée</option>
            </select>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Nouvelle campagne
          </button>
        </div>
      </div>

      {/* Table des campagnes */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nom</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Envoyés</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ouverts</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Clics</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Créé le</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredCampaigns.map((campaign) => (
                <tr key={campaign.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{campaign.name}</div>
                    {campaign.target_audience === 'home_promo' && (
                      <div className="text-xs text-orange-600 font-medium mt-1">Bande promo accueil</div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      campaign.type === 'email' ? 'bg-blue-100 text-blue-600' :
                      campaign.type === 'sms' ? 'bg-green-100 text-green-600' :
                      campaign.type === 'social' ? 'bg-purple-100 text-purple-600' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      <i className={`mr-1 ${
                        campaign.type === 'email' ? 'ri-mail-line' :
                        campaign.type === 'sms' ? 'ri-phone-line' :
                        campaign.type === 'social' ? 'ri-share-line' :
                        'ri-question-line'
                      }`}></i>
                      {campaign.type === 'email' ? 'Email' :
                       campaign.type === 'sms' ? 'SMS' :
                       campaign.type === 'social' ? 'Social' :
                       campaign.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      campaign.status === 'sent' ? 'bg-green-100 text-green-800' :
                      campaign.status === 'scheduled' ? 'bg-blue-100 text-blue-800' :
                      campaign.status === 'draft' ? 'bg-gray-100 text-gray-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {campaign.status === 'sent' ? 'Envoyée' :
                       campaign.status === 'scheduled' ? 'Programmée' :
                       campaign.status === 'draft' ? 'Brouillon' :
                       campaign.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {campaign.sent_count}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div>
                      <span className="font-semibold">{campaign.opened_count}</span>
                      {campaign.sent_count > 0 && (
                        <div className="text-xs text-gray-500">
                          ({Math.round((campaign.opened_count / campaign.sent_count) * 100)}%)
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div>
                      <span className="font-semibold">{campaign.clicked_count}</span>
                      {campaign.sent_count > 0 && (
                        <div className="text-xs text-gray-500">
                          ({Math.round((campaign.clicked_count / campaign.sent_count) * 100)}%)
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(campaign.created_at).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => openEditModal(campaign)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Modifier"
                      >
                        <i className="ri-edit-line"></i>
                      </button>
                      <button
                        onClick={() => handleDuplicateCampaign(campaign)}
                        className="text-gray-600 hover:text-gray-900"
                        title="Dupliquer"
                      >
                        <i className="ri-file-copy-line"></i>
                      </button>
                      {campaign.status === 'draft' && (
                        <button
                          onClick={() => handleSendCampaign(campaign.id)}
                          className="text-green-600 hover:text-green-900"
                          title="Envoyer"
                        >
                          <i className="ri-send-plane-line"></i>
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteCampaign(campaign.id)}
                        className="text-red-600 hover:text-red-900"
                        title="Supprimer"
                      >
                        <i className="ri-delete-bin-line"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de création de campagne */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">Nouvelle campagne</h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  resetNewCampaign();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <i className="ri-close-line text-2xl"></i>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom de la campagne *
                </label>
                <input
                  type="text"
                  value={newCampaign.name}
                  onChange={(e) => setNewCampaign(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: Promotion Printemps 2024"
                />
              </div>

              {/* Type, Statut, Audience - Same row */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type de campagne
                  </label>
                  <select
                    value={newCampaign.type}
                    onChange={(e) => setNewCampaign(prev => ({ ...prev, type: e.target.value as Campaign['type'] }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="email">Email</option>
                    <option value="sms">SMS</option>
                    <option value="push">Notification Push</option>
                    <option value="social">Réseaux Sociaux</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Statut
                  </label>
                  <select
                    value={newCampaign.status}
                    onChange={(e) => setNewCampaign(prev => ({ ...prev, status: e.target.value as Campaign['status'] }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="draft">Brouillon</option>
                    <option value="scheduled">Programmée</option>
                    <option value="sent">Envoyée</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Audience cible
                  </label>
                  <select
                    value={newCampaign.target_audience}
                    onChange={(e) => setNewCampaign(prev => ({ ...prev, target_audience: e.target.value as Campaign['target_audience'] }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">Tous les clients</option>
                    <option value="active">Clients actifs</option>
                    <option value="inactive">Clients inactifs</option>
                    <option value="new">Nouveaux clients</option>
                    <option value="loyal">Clients fidèles</option>
                    <option value="home_promo">Bande promo accueil</option>
                  </select>
                </div>
              </div>

              {newCampaign.target_audience === 'home_promo' ? (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Titre visible
                    </label>
                    <input
                      type="text"
                      value={newCampaign.subject}
                      onChange={(e) => setNewCampaign(prev => ({ ...prev, subject: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Ex: Promo flash sur les fruits de mer"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <textarea
                      value={newCampaign.home_promo_config.description}
                      onChange={(e) =>
                        setNewCampaign(prev => ({
                          ...prev,
                          home_promo_config: {
                            ...prev.home_promo_config,
                            description: e.target.value,
                          },
                        }))
                      }
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Texte affiché dans la bande promo..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Prix initial</label>
                      <input
                        type="text"
                        value={newCampaign.home_promo_config.oldPrice}
                        onChange={(e) =>
                          setNewCampaign(prev => ({
                            ...prev,
                            home_promo_config: {
                              ...prev.home_promo_config,
                              oldPrice: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        placeholder="12 000 CFA"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Prix promo</label>
                      <input
                        type="text"
                        value={newCampaign.home_promo_config.newPrice}
                        onChange={(e) =>
                          setNewCampaign(prev => ({
                            ...prev,
                            home_promo_config: {
                              ...prev.home_promo_config,
                              newPrice: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        placeholder="9 000 CFA"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Remise</label>
                      <input
                        type="text"
                        value={newCampaign.home_promo_config.discount}
                        onChange={(e) =>
                          setNewCampaign(prev => ({
                            ...prev,
                            home_promo_config: {
                              ...prev.home_promo_config,
                              discount: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        placeholder="-25%"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Code promo</label>
                      <input
                        type="text"
                        value={newCampaign.home_promo_config.code}
                        onChange={(e) =>
                          setNewCampaign(prev => ({
                            ...prev,
                            home_promo_config: {
                              ...prev.home_promo_config,
                              code: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        placeholder="IKIGAI25"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Texte du bouton</label>
                      <input
                        type="text"
                        value={newCampaign.home_promo_config.ctaLabel}
                        onChange={(e) =>
                          setNewCampaign(prev => ({
                            ...prev,
                            home_promo_config: {
                              ...prev.home_promo_config,
                              ctaLabel: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        placeholder="Voir l’offre"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Lien du bouton</label>
                      <input
                        type="text"
                        value={newCampaign.link_url}
                        onChange={(e) => setNewCampaign(prev => ({ ...prev, link_url: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        placeholder="/promotions"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fin de l’offre</label>
                    <input
                      type="datetime-local"
                      value={newCampaign.scheduled_at}
                      onChange={(e) => setNewCampaign(prev => ({ ...prev, scheduled_at: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </>
              ) : (newCampaign.type === 'email' || newCampaign.type === 'sms') ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {newCampaign.type === 'email' ? 'Sujet' : 'Message'}
                  </label>
                  <input
                    type="text"
                    value={newCampaign.subject}
                    onChange={(e) => setNewCampaign(prev => ({ ...prev, subject: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder={newCampaign.type === 'email' ? 'Sujet de l\'email' : 'Texte du SMS'}
                  />
                </div>
              ) : null}

              {newCampaign.target_audience !== 'home_promo' && newCampaign.type === 'email' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contenu
                  </label>
                  <textarea
                    value={newCampaign.content}
                    onChange={(e) => setNewCampaign(prev => ({ ...prev, content: e.target.value }))}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Contenu de l'email..."
                  />
                </div>
              )}
            </div>

            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  resetNewCampaign();
                }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleCreateCampaign}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Créer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal d'édition de campagne */}
      {showEditModal && editingCampaign && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">Modifier la campagne</h2>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingCampaign(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <i className="ri-close-line text-2xl"></i>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom de la campagne *
                </label>
                <input
                  type="text"
                  value={editingCampaign.name}
                  onChange={(e) => setEditingCampaign(prev => prev ? { ...prev, name: e.target.value } : null)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Nom de la campagne"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type *
                </label>
                <select
                  value={editingCampaign.type}
                  onChange={(e) => setEditingCampaign(prev => prev ? { ...prev, type: e.target.value as Campaign['type'] } : null)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="email">Email</option>
                  <option value="sms">SMS</option>
                  <option value="push">Notification push</option>
                  <option value="social">Réseaux sociaux</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Statut *
                </label>
                <select
                  value={editingCampaign.status}
                  onChange={(e) => setEditingCampaign(prev => prev ? { ...prev, status: e.target.value as Campaign['status'] } : null)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="draft">Brouillon</option>
                  <option value="scheduled">Programmée</option>
                  <option value="sent">Envoyée</option>
                  <option value="cancelled">Annulée</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Audience cible *
                </label>
                  <select
                    value={editingCampaign.target_audience}
                    onChange={(e) => setEditingCampaign(prev => prev ? { ...prev, target_audience: e.target.value as Campaign['target_audience'] } : null)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">Tous les utilisateurs</option>
                    <option value="active">Utilisateurs actifs</option>
                    <option value="inactive">Utilisateurs inactifs</option>
                    <option value="new">Nouveaux utilisateurs</option>
                    <option value="loyal">Utilisateurs fidèles</option>
                    <option value="home_promo">Bande promo accueil</option>
                  </select>
              </div>

              {editingCampaign.target_audience === 'home_promo' ? (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Titre visible *
                    </label>
                    <input
                      type="text"
                      value={editingCampaign.subject || ''}
                      onChange={(e) => setEditingCampaign(prev => prev ? { ...prev, subject: e.target.value } : null)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <textarea
                      value={editingCampaign.home_promo_config?.description || ''}
                      onChange={(e) =>
                        setEditingCampaign(prev =>
                          prev
                            ? {
                                ...prev,
                                home_promo_config: {
                                  ...defaultHomePromoConfig,
                                  ...prev.home_promo_config,
                                  description: e.target.value,
                                },
                              }
                            : null
                        )
                      }
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Prix initial</label>
                      <input
                        type="text"
                        value={editingCampaign.home_promo_config?.oldPrice || ''}
                        onChange={(e) =>
                          setEditingCampaign(prev =>
                            prev
                              ? {
                                  ...prev,
                                  home_promo_config: {
                                    ...defaultHomePromoConfig,
                                    ...prev.home_promo_config,
                                    oldPrice: e.target.value,
                                  },
                                }
                              : null
                          )
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Prix promo</label>
                      <input
                        type="text"
                        value={editingCampaign.home_promo_config?.newPrice || ''}
                        onChange={(e) =>
                          setEditingCampaign(prev =>
                            prev
                              ? {
                                  ...prev,
                                  home_promo_config: {
                                    ...defaultHomePromoConfig,
                                    ...prev.home_promo_config,
                                    newPrice: e.target.value,
                                  },
                                }
                              : null
                          )
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Remise</label>
                      <input
                        type="text"
                        value={editingCampaign.home_promo_config?.discount || ''}
                        onChange={(e) =>
                          setEditingCampaign(prev =>
                            prev
                              ? {
                                  ...prev,
                                  home_promo_config: {
                                    ...defaultHomePromoConfig,
                                    ...prev.home_promo_config,
                                    discount: e.target.value,
                                  },
                                }
                              : null
                          )
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Code promo</label>
                      <input
                        type="text"
                        value={editingCampaign.home_promo_config?.code || ''}
                        onChange={(e) =>
                          setEditingCampaign(prev =>
                            prev
                              ? {
                                  ...prev,
                                  home_promo_config: {
                                    ...defaultHomePromoConfig,
                                    ...prev.home_promo_config,
                                    code: e.target.value,
                                  },
                                }
                              : null
                          )
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Texte du bouton</label>
                      <input
                        type="text"
                        value={editingCampaign.home_promo_config?.ctaLabel || ''}
                        onChange={(e) =>
                          setEditingCampaign(prev =>
                            prev
                              ? {
                                  ...prev,
                                  home_promo_config: {
                                    ...defaultHomePromoConfig,
                                    ...prev.home_promo_config,
                                    ctaLabel: e.target.value,
                                  },
                                }
                              : null
                          )
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Lien du bouton</label>
                      <input
                        type="text"
                        value={editingCampaign.link_url || ''}
                        onChange={(e) => setEditingCampaign(prev => prev ? { ...prev, link_url: e.target.value } : null)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fin de l’offre</label>
                    <input
                      type="datetime-local"
                      value={editingCampaign.scheduled_at || ''}
                      onChange={(e) => setEditingCampaign(prev => prev ? { ...prev, scheduled_at: e.target.value } : null)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </>
              ) : (editingCampaign.type === 'email' || editingCampaign.type === 'sms') ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {editingCampaign.type === 'email' ? 'Sujet' : 'Texte'} *
                  </label>
                  <input
                    type="text"
                    value={editingCampaign.subject || ''}
                    onChange={(e) => setEditingCampaign(prev => prev ? { ...prev, subject: e.target.value } : null)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder={editingCampaign.type === 'email' ? 'Sujet de l\'email' : 'Texte du SMS'}
                  />
                </div>
              ) : null}

              {editingCampaign.target_audience !== 'home_promo' && editingCampaign.type === 'email' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contenu
                  </label>
                  <textarea
                    value={editingCampaign.content || ''}
                    onChange={(e) => setEditingCampaign(prev => prev ? { ...prev, content: e.target.value } : null)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Contenu de l'email..."
                  />
                </div>
              )}
            </div>

            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingCampaign(null);
                }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleEditCampaign}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Modifier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
