import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore as useAuth } from 'store/useAuthStore';
import { AdminTable } from 'components/admin';


interface Campaign {
  id: number;
  name: string;
  type: string;
  status: string;
  sent: number;
  opened: number;
  clicked: number;
  created_at: string;
}

export default function AdminMarketingPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [campaigns, setCampaigns] = useState<Campaign[]>([
    {
      id: 1,
      name: 'Promotion Printemps 2024',
      type: 'Email',
      status: 'Envoyée',
      sent: 1250,
      opened: 875,
      clicked: 342,
      created_at: '2024-03-15T10:00:00Z'
    },
    {
      id: 2,
      name: 'Nouveaux produits Bio',
      type: 'Email',
      status: 'Brouillon',
      sent: 0,
      opened: 0,
      clicked: 0,
      created_at: '2024-03-20T14:30:00Z'
    },
    {
      id: 3,
      name: 'Offre spéciale Ramadan',
      type: 'SMS',
      status: 'Programmée',
      sent: 0,
      opened: 0,
      clicked: 0,
      created_at: '2024-03-18T16:45:00Z'
    },
    {
      id: 4,
      name: 'Campagne réseaux sociaux',
      type: 'Social',
      status: 'Envoyée',
      sent: 2500,
      opened: 1800,
      clicked: 450,
      created_at: '2024-03-10T09:15:00Z'
    }
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Tous');

  const statusOptions = ['Tous', 'Brouillon', 'Programmée', 'Envoyée', 'Annulée'];

  const filteredCampaigns = campaigns.filter(campaign => {
    const matchesSearch = campaign.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'Tous' || campaign.status === statusFilter;
    return matchesSearch && matchesStatus;
  });
  const [showCampaignModal, setShowCampaignModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);

  const [campaignFormData, setCampaignFormData] = useState({
    name: '',
    type: 'Email',
    status: 'Brouillon',
    sent: 0,
    opened: 0,
    clicked: 0
  });

  useEffect(() => {
   const checkAdmin = async () => {
     if (!user) {
       navigate('/login');
       return;
     }

     try {
       // Vérification frontend uniquement - utiliser le rôle du user depuis le store
       if (user.role !== 'ADMIN') {
         alert('⛔ Accès refusé : Vous n\'êtes pas administrateur');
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

  const handleCampaignInputChange = (field: string, value: string | number) => {
    setCampaignFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleCampaignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const campaignData = {
        name: campaignFormData.name,
        type: campaignFormData.type,
        status: campaignFormData.status,
        sent: campaignFormData.sent,
        opened: campaignFormData.opened,
        clicked: campaignFormData.clicked,
        created_at: new Date().toISOString()
      };

      if (editingCampaign) {
        // For now, since campaigns are hardcoded, just update the state
        setCampaigns(prev => prev.map(c => c.id === editingCampaign.id ? { ...c, ...campaignData } : c));
        alert('✅ Campagne mise à jour avec succès !');
      } else {
        // Add new campaign
        const newCampaign = { ...campaignData, id: Date.now() };
        setCampaigns(prev => [...prev, newCampaign]);
        alert('✅ Campagne créée avec succès !');
      }

      setShowCampaignModal(false);
      setEditingCampaign(null);
      resetCampaignForm();
    } catch (err: any) {
      console.error('Erreur:', err);
      alert('❌ Erreur : ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditCampaign = (campaign: Campaign) => {
    setEditingCampaign(campaign);
    setCampaignFormData({
      name: campaign.name,
      type: campaign.type,
      status: campaign.status,
      sent: campaign.sent,
      opened: campaign.opened,
      clicked: campaign.clicked
    });
    setShowCampaignModal(true);
  };

  const resetCampaignForm = () => {
    setCampaignFormData({
      name: '',
      type: 'Email',
      status: 'Brouillon',
      sent: 0,
      opened: 0,
      clicked: 0
    });
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center">
        <div className="text-center">
          <i className="ri-loader-4-line text-4xl text-[#FE7C04] animate-spin"></i>
          <p className="mt-4 text-gray-600 text-sm">Chargement...</p>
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
            <h1 className="text-3xl font-bold mb-2">Marketing 📢</h1>
            <p className="text-orange-100 text-lg">Gérez vos campagnes marketing et communications</p>
          </div>
          <div className="hidden md:block">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
              <i className="ri-megaphone-line text-4xl text-white"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Métriques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Campagnes totales</p>
              <p className="text-2xl font-bold text-gray-900">{campaigns.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="ri-mail-send-line text-2xl text-blue-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Campagnes envoyées</p>
              <p className="text-2xl font-bold text-gray-900">
                {campaigns.filter(c => c.status === 'Envoyée').length}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <i className="ri-check-double-line text-2xl text-green-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">En cours de préparation</p>
              <p className="text-2xl font-bold text-gray-900">
                {campaigns.filter(c => c.status === 'Brouillon' || c.status === 'Programmée').length}
              </p>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <i className="ri-time-line text-2xl text-orange-600"></i>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Taux de succès moyen</p>
              <p className="text-2xl font-bold text-gray-900">
                {campaigns.filter(c => c.sent > 0).length > 0
                  ? Math.round(campaigns.filter(c => c.sent > 0).reduce((sum, c) => sum + (c.clicked / c.sent), 0) / campaigns.filter(c => c.sent > 0).length * 100)
                  : 0}%
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <i className="ri-bar-chart-line text-2xl text-purple-600"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Filtres et recherche */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center flex-1">
            <div className="relative flex-1">
              <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg"></i>
              <input
                type="text"
                placeholder="Rechercher par nom de campagne..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent cursor-pointer">
              {statusOptions.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <button
            onClick={() => {
              setEditingCampaign(null);
              resetCampaignForm();
              setShowCampaignModal(true);
            }}
            className="px-6 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-semibold cursor-pointer whitespace-nowrap flex items-center gap-2"
          >
            <i className="ri-add-line text-lg"></i>
            Nouvelle campagne
          </button>
        </div>
      </div>

      {/* Campaigns Table */}
      <AdminTable
        data={filteredCampaigns}
        columns={[
          {
            key: 'name',
            header: 'Campagne',
            render: (_, item: Campaign) => (
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  item.type === 'Email' ? 'bg-blue-100 text-blue-600' :
                  item.type === 'SMS' ? 'bg-green-100 text-green-600' :
                  item.type === 'Social' ? 'bg-purple-100 text-purple-600' :
                  'bg-orange-100 text-orange-600'
                }`}>
                  <i className={`${
                    item.type === 'Email' ? 'ri-mail-line' :
                    item.type === 'SMS' ? 'ri-phone-line' :
                    item.type === 'Social' ? 'ri-share-line' :
                    'ri-megaphone-line'
                  } text-lg`}></i>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-800">{item.name}</div>
                  <div className="text-xs text-gray-500">{item.type}</div>
                </div>
              </div>
            )
          },
          {
            key: 'status',
            header: 'Statut',
            render: (_, item: Campaign) => (
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                item.status === 'Envoyée' ? 'bg-green-100 text-green-800' :
                item.status === 'Programmée' ? 'bg-blue-100 text-blue-800' :
                item.status === 'Brouillon' ? 'bg-gray-100 text-gray-800' :
                'bg-red-100 text-red-800'
              }`}>
                {item.status}
              </span>
            )
          },
          {
            key: 'sent',
            header: 'Envoyés',
            render: (_, item: Campaign) => (
              <span className="text-sm font-semibold text-gray-800">{item.sent}</span>
            )
          },
          {
            key: 'opened',
            header: 'Ouverts',
            render: (_, item: Campaign) => (
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-800">{item.opened}</span>
                {item.sent > 0 && (
                  <span className="text-xs text-gray-500">
                    ({Math.round((item.opened / item.sent) * 100)}%)
                  </span>
                )}
              </div>
            )
          },
          {
            key: 'clicked',
            header: 'Clics',
            render: (_, item: Campaign) => (
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-800">{item.clicked}</span>
                {item.sent > 0 && (
                  <span className="text-xs text-gray-500">
                    ({Math.round((item.clicked / item.sent) * 100)}%)
                  </span>
                )}
              </div>
            )
          },
          {
            key: 'created_at',
            header: 'Date',
            render: (_, item: Campaign) => (
              <span className="text-sm text-gray-600">
                {new Date(item.created_at).toLocaleDateString('fr-FR')}
              </span>
            )
          },
          {
            key: 'actions',
            header: 'Actions',
            render: (_, item: Campaign) => (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleEditCampaign(item)}
                  className="w-8 h-8 flex items-center justify-center hover:bg-blue-50 text-blue-600 hover:text-blue-700 rounded transition-colors cursor-pointer"
                  title="Modifier"
                >
                  <i className="ri-edit-line text-lg"></i>
                </button>
                <button
                  className="w-8 h-8 flex items-center justify-center hover:bg-gray-50 text-gray-600 hover:text-gray-700 rounded transition-colors cursor-pointer"
                  title="Dupliquer"
                >
                  <i className="ri-file-copy-line text-lg"></i>
                </button>
                <button
                  className="w-8 h-8 flex items-center justify-center hover:bg-red-50 text-red-600 hover:text-red-700 rounded transition-colors cursor-pointer"
                  title="Supprimer"
                >
                  <i className="ri-delete-bin-line text-lg"></i>
                </button>
              </div>
            )
          }
        ]}
        emptyMessage="Aucune campagne trouvée. Cliquez sur 'Nouvelle campagne' pour créer votre première campagne."
        emptyIcon="ri-mail-send-line"
      />

    {/* Modal Campagne */}
      {showCampaignModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4 overflow-y-auto py-8">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full p-6 my-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-800">
                {editingCampaign ? 'Modifier la campagne' : 'Créer une campagne'}
              </h3>
              <button
                onClick={() => {
                  setShowCampaignModal(false);
                  setEditingCampaign(null);
                  resetCampaignForm();
                }}
                className="w-10 h-10 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
              >
                <i className="ri-close-line text-2xl"></i>
              </button>
            </div>

            <form onSubmit={handleCampaignSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nom de la campagne *</label>
                  <input
                    type="text"
                    value={campaignFormData.name}
                    onChange={(e) => handleCampaignInputChange('name', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Type *</label>
                  <select
                    value={campaignFormData.type}
                    onChange={(e) => handleCampaignInputChange('type', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm cursor-pointer"
                    required
                  >
                    <option value="Email">Email</option>
                    <option value="SMS">SMS</option>
                    <option value="Push">Push</option>
                    <option value="Social">Réseaux sociaux</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Statut *</label>
                  <select
                    value={campaignFormData.status}
                    onChange={(e) => handleCampaignInputChange('status', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm cursor-pointer"
                    required
                  >
                    <option value="Brouillon">Brouillon</option>
                    <option value="Programmée">Programmée</option>
                    <option value="Envoyée">Envoyée</option>
                    <option value="Annulée">Annulée</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Envoyés</label>
                  <input
                    type="number"
                    value={campaignFormData.sent}
                    onChange={(e) => handleCampaignInputChange('sent', parseInt(e.target.value))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Ouverts</label>
                  <input
                    type="number"
                    value={campaignFormData.opened}
                    onChange={(e) => handleCampaignInputChange('opened', parseInt(e.target.value))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Clics</label>
                  <input
                    type="number"
                    value={campaignFormData.clicked}
                    onChange={(e) => handleCampaignInputChange('clicked', parseInt(e.target.value))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCampaignModal(false);
                    setEditingCampaign(null);
                    resetCampaignForm();
                  }}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium cursor-pointer whitespace-nowrap"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 px-4 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-medium cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <i className="ri-loader-4-line animate-spin"></i>
                      Enregistrement...
                    </span>
                  ) : (
                    <>{editingCampaign ? 'Mettre à jour' : 'Créer'}</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
