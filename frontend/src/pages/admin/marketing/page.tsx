import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore as useAuth } from 'store/useAuthStore';
import { getMarketingService, Campaign } from '../../../services/marketingService';
import CampaignFormModal from './components/CampaignFormModal';
import { buildCampaignPayload, defaultHomePromoConfig, parseHomePromoConfig } from './campaignForm';
import { usePopup } from '../../../hooks/usePopup';
import { apiRequest } from '../../../lib/apiClient';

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

  const handleSendCampaign = async (campaign: Campaign) => {
    // Les campagnes « email » partent réellement aux abonnés (Brevo) ; les autres sont publiées sur l'accueil
    const isEmail = campaign.type === 'email' && campaign.target_audience !== 'home_promo';
    const activeSubscribers = subscribers.filter((s) => s.is_active !== false).length;
    showConfirm(
      isEmail ? 'Envoyer l’email aux abonnés' : 'Publier sur l’accueil',
      isEmail
        ? `L’email « ${campaign.subject || campaign.name} » sera envoyé à ${activeSubscribers} abonné(s) de la newsletter, puis la campagne sera publiée sur l’accueil. L’envoi est définitif.`
        : 'La campagne apparaîtra sur la page d’accueil de la boutique (bandeau et encart « En ce moment »).',
      async () => {
        try {
          const result = await getMarketingService().sendCampaign(campaign.id);
          await loadCampaigns();
          showSuccess(isEmail ? 'Email envoyé' : 'Campagne publiée', result.message);
        } catch (error) {
          showError(isEmail ? 'Envoi impossible' : 'Publication impossible', error instanceof Error ? error.message : 'Réessayez dans un instant.');
        }
      },
      undefined,
      isEmail ? 'Envoyer' : 'Publier',
      'Annuler'
    );
  };

  const handleUnpublishCampaign = async (campaignId: string) => {
    try {
      await getMarketingService().updateCampaign(campaignId, { status: 'draft' });
      await loadCampaigns();
      showSuccess('Campagne retirée', 'Elle n’apparaît plus sur l’accueil.');
    } catch {
      showError('Modification impossible', 'La campagne n’a pas pu être retirée.');
    }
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
      <div className="mb-6 pb-2">
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Marketing</h1>
        <p className="mt-1 text-gray-500">Gérez vos campagnes marketing et communications</p>
      </div>

      {/* Métriques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-2xl p-6 ring-1 ring-gray-900/5">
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

        <div className="bg-white rounded-2xl p-6 ring-1 ring-gray-900/5">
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

        <div className="bg-white rounded-2xl p-6 ring-1 ring-gray-900/5">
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

        <div className="bg-white rounded-2xl p-6 ring-1 ring-gray-900/5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Publiées sur l’accueil</p>
              <p className="text-2xl font-bold text-gray-900">{campaigns.filter((c) => c.status === 'sent').length}</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <i className="ri-bar-chart-line text-2xl text-purple-600"></i>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 mb-6 ring-1 ring-gray-900/5">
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
      <div className="bg-white rounded-2xl p-6 mb-6 ring-1 ring-gray-900/5">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Rechercher une campagne..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>
          <div className="md:w-48">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
            >
              <option value="all">Tous les statuts</option>
              <option value="draft">Brouillon</option>
              <option value="scheduled">Programmée</option>
              <option value="sent">Publiée</option>
              <option value="cancelled">Annulée</option>
            </select>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-2 bg-gray-900 text-white rounded-full hover:bg-gray-800 transition-colors"
          >
            Nouvelle campagne
          </button>
        </div>
      </div>

      {/* Table des campagnes */}
      <div className="bg-white rounded-2xl overflow-hidden ring-1 ring-gray-900/5">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nom</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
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
                      {campaign.status === 'sent' ? 'Publiée' :
                       campaign.status === 'scheduled' ? 'Programmée' :
                       campaign.status === 'draft' ? 'Brouillon' :
                       campaign.status}
                    </span>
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
                          onClick={() => handleSendCampaign(campaign)}
                          className="text-green-600 hover:text-green-900"
                          title={campaign.type === 'email' ? 'Envoyer aux abonnés' : 'Publier sur l’accueil'}
                          aria-label={campaign.type === 'email' ? 'Envoyer aux abonnés' : 'Publier sur l’accueil'}
                        >
                          <i className="ri-send-plane-line"></i>
                        </button>
                      )}
                      {campaign.status === 'sent' && (
                        <button
                          onClick={() => handleUnpublishCampaign(campaign.id)}
                          className="text-gray-600 hover:text-gray-900"
                          title="Retirer de l’accueil"
                          aria-label="Retirer de l’accueil"
                        >
                          <i className="ri-eye-off-line"></i>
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

      {showCreateModal && (
        <CampaignFormModal
          mode="create"
          values={newCampaign}
          onChange={(patch) => setNewCampaign((prev) => ({ ...prev, ...patch }))}
          onPromoChange={(patch) =>
            setNewCampaign((prev) => ({
              ...prev,
              home_promo_config: { ...prev.home_promo_config, ...patch },
            }))
          }
          onSubmit={handleCreateCampaign}
          onClose={() => {
            setShowCreateModal(false);
            resetNewCampaign();
          }}
        />
      )}

      {showEditModal && editingCampaign && (
        <CampaignFormModal
          mode="edit"
          values={editingCampaign}
          onChange={(patch) => setEditingCampaign((prev) => (prev ? { ...prev, ...patch } : null))}
          onPromoChange={(patch) =>
            setEditingCampaign((prev) =>
              prev
                ? {
                    ...prev,
                    home_promo_config: { ...defaultHomePromoConfig, ...prev.home_promo_config, ...patch },
                  }
                : null
            )
          }
          onSubmit={handleEditCampaign}
          onClose={() => {
            setShowEditModal(false);
            setEditingCampaign(null);
          }}
        />
      )}
    </div>
  );
}
