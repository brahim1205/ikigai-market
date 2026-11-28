import { useState, useEffect } from 'react';
import { useAuthStore } from 'store/useAuthStore';
import { apiRequest } from 'lib/apiClient';
import SEOHead from 'components/SEOHead';
import CommonNavbar from 'components/CommonNavbar';
import { ConfirmDialog, SuccessDialog, ErrorDialog } from 'components/ui/Modal';
import PromoCodeFormModal, { type PromoCodeFormData } from './components/PromoCodeFormModal';

interface PromoCode {
  id: number;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  minimum_amount?: number;
  maximum_discount?: number;
  usage_limit?: number;
  used_count: number;
  valid_from: string;
  valid_until: string;
  is_active: boolean;
  created_at: string;
}

interface PromoCodeStats {
  total_codes: number;
  active_codes: number;
  total_usage: number;
  total_discount_given?: number;
}

export default function AdminPromoCodesPage() {
  const { user } = useAuthStore();

  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [stats, setStats] = useState<PromoCodeStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCode, setEditingCode] = useState<PromoCode | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [formData, setFormData] = useState<PromoCodeFormData>({
    code: '',
    discount_type: 'percentage',
    discount_value: '',
    minimum_amount: '',
    maximum_discount: '',
    usage_limit: '',
    valid_from: '',
    valid_until: '',
    is_active: true
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // États pour les popups
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{id: number, code: string} | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Charger les données
  useEffect(() => {
    loadPromoCodes();
    loadStats();
  }, []);

  const loadPromoCodes = async () => {
    try {
      const response: any = await apiRequest('/admin/promo-codes');
      setPromoCodes(response.data || []);
    } catch (error: any) {
      setErrorMessage('Erreur: Impossible de charger les codes promo');
      setShowError(true);
    }
  };

  const loadStats = async () => {
    try {
      const response: any = await apiRequest('/admin/promo-codes/stats');
      setStats(response.data);
    } catch (error: any) {
      // Error silently ignored;
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      code: '',
      discount_type: 'percentage',
      discount_value: '',
      minimum_amount: '',
      maximum_discount: '',
      usage_limit: '',
      valid_from: '',
      valid_until: '',
      is_active: true
    });
    setFormErrors({});
  };

  const openCreateModal = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const openEditModal = (promoCode: PromoCode) => {
    setFormData({
      code: promoCode.code,
      discount_type: promoCode.discount_type,
      discount_value: promoCode.discount_value.toString(),
      minimum_amount: promoCode.minimum_amount?.toString() || '',
      maximum_discount: promoCode.maximum_discount?.toString() || '',
      usage_limit: promoCode.usage_limit?.toString() || '',
      valid_from: new Date(promoCode.valid_from).toISOString().slice(0, 16),
      valid_until: new Date(promoCode.valid_until).toISOString().slice(0, 16),
      is_active: promoCode.is_active
    });
    setEditingCode(promoCode);
    setShowEditModal(true);
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.code.trim()) {
      errors.code = 'Le code promo est requis';
    } else if (formData.code.length < 3) {
      errors.code = 'Le code doit contenir au moins 3 caractères';
    }

    if (!formData.discount_value) {
      errors.discount_value = 'La valeur de remise est requise';
    } else {
      const value = parseFloat(formData.discount_value);
      if (isNaN(value) || value <= 0) {
        errors.discount_value = 'La valeur doit être un nombre positif';
      } else if (formData.discount_type === 'percentage' && value > 100) {
        errors.discount_value = 'Le pourcentage ne peut pas dépasser 100%';
      }
    }

    if (!formData.valid_from) {
      errors.valid_from = 'La date de début est requise';
    }

    if (!formData.valid_until) {
      errors.valid_until = 'La date de fin est requise';
    }

    if (formData.valid_from && formData.valid_until) {
      const startDate = new Date(formData.valid_from);
      const endDate = new Date(formData.valid_until);
      if (startDate >= endDate) {
        errors.valid_until = 'La date de fin doit être après la date de début';
      }
    }

    if (formData.minimum_amount) {
      const minAmount = parseFloat(formData.minimum_amount);
      if (isNaN(minAmount) || minAmount < 0) {
        errors.minimum_amount = 'Le montant minimum doit être positif';
      }
    }

    if (formData.maximum_discount) {
      const maxDiscount = parseFloat(formData.maximum_discount);
      if (isNaN(maxDiscount) || maxDiscount < 0) {
        errors.maximum_discount = 'La remise maximum doit être positive';
      }
    }

    if (formData.usage_limit) {
      const limit = parseInt(formData.usage_limit);
      if (isNaN(limit) || limit < 1) {
        errors.usage_limit = 'La limite d\'utilisation doit être d\'au moins 1';
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      const submitData = {
        code: formData.code.toUpperCase(),
        discount_type: formData.discount_type,
        discount_value: parseFloat(formData.discount_value),
        // null (et non undefined) pour qu'un champ vidé efface bien l'ancienne valeur à la modification
        minimum_amount: formData.minimum_amount ? parseFloat(formData.minimum_amount) : null,
        maximum_discount: formData.maximum_discount ? parseFloat(formData.maximum_discount) : null,
        usage_limit: formData.usage_limit ? parseInt(formData.usage_limit) : null,
        valid_from: new Date(formData.valid_from).toISOString(),
        valid_until: new Date(formData.valid_until).toISOString(),
        is_active: formData.is_active
      };

      if (editingCode) {
        await apiRequest(`/admin/promo-codes/${editingCode.id}`, {
          method: 'PUT',
          body: JSON.stringify(submitData)
        });
        setSuccessMessage('Code promo modifié avec succès');
        setShowSuccess(true);
      } else {
        await apiRequest('/admin/promo-codes', {
          method: 'POST',
          body: JSON.stringify(submitData)
        });
        setSuccessMessage('Code promo créé avec succès');
        setShowSuccess(true);
      }

      setShowCreateModal(false);
      setShowEditModal(false);
      loadPromoCodes();
      loadStats();
    } catch (error: any) {
      setErrorMessage('Erreur: ' + (error.message || 'Une erreur est survenue'));
      setShowError(true);
    }
  };

  const handleDelete = async (id: number, code: string) => {
    setDeleteTarget({ id, code });
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    
    try {
      await apiRequest(`/admin/promo-codes/${deleteTarget.id}`, {
        method: 'DELETE'
      });
      setSuccessMessage('Code promo supprimé avec succès');
      setShowSuccess(true);
      loadPromoCodes();
      loadStats();
    } catch (error: any) {
      setErrorMessage('Erreur: Impossible de supprimer le code promo');
      setShowError(true);
    } finally {
      setShowDeleteConfirm(false);
      setDeleteTarget(null);
    }
  };

  const toggleStatus = async (promoCode: PromoCode) => {
    try {
      await apiRequest(`/admin/promo-codes/${promoCode.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...promoCode,
          is_active: !promoCode.is_active
        })
      });
      setSuccessMessage(`Code promo ${!promoCode.is_active ? 'activé' : 'désactivé'}`);
      setShowSuccess(true);
      loadPromoCodes();
    } catch (error: any) {
      setErrorMessage('Erreur: Impossible de modifier le statut');
      setShowError(true);
    }
  };

  const filteredPromoCodes = promoCodes.filter(promo => {
    const matchesSearch = promo.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' ||
      (statusFilter === 'active' && promo.is_active) ||
      (statusFilter === 'inactive' && !promo.is_active);
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand"></div>
      </div>
    );
  }

  return (
    <>
      <SEOHead
        title="Codes Promo - Administration"
        description="Gérer les codes promo de IKIGAI Market"
      />

      <div className="min-h-screen bg-gray-50">
        <CommonNavbar />

        <main className="pt-24 pb-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Header */}
            <div className="mb-8">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">Codes Promo</h1>
                  <p className="text-gray-600">Gérer les codes de réduction et promotions</p>
                </div>
                <button
                  onClick={openCreateModal}
                  className="bg-brand text-white px-6 py-3 rounded-full hover:bg-brand-hover transition-colors font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <i className="ri-add-line"></i>
                  Nouveau code promo
                </button>
              </div>
            </div>

            {/* Stats Cards */}
            {stats && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="bg-white rounded-xl shadow-md p-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <i className="ri-coupon-line text-2xl text-blue-600"></i>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Total codes</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.total_codes}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-md p-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                      <i className="ri-check-line text-2xl text-green-600"></i>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Codes actifs</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.active_codes}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-md p-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                      <i className="ri-shopping-bag-line text-2xl text-purple-600"></i>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Utilisations</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.total_usage}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-md p-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                      <i className="ri-money-dollar-circle-line text-2xl text-orange-600"></i>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Remises accordées</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.total_discount_given?.toLocaleString() || 0} FCFA</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-md p-6 mb-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Rechercher un code promo..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  />
                </div>
                <div className="sm:w-48">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  >
                    <option value="all">Tous les statuts</option>
                    <option value="active">Actifs</option>
                    <option value="inactive">Inactifs</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Promo Codes List */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Code
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Remise
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Utilisation
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Validité
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Statut
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredPromoCodes.map((promo) => (
                      <tr key={promo.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-10 h-10 bg-brand-soft rounded-full flex items-center justify-center mr-3">
                              <i className="ri-coupon-line text-brand"></i>
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-900">{promo.code}</div>
                              <div className="text-sm text-gray-500">
                                Créé le {new Date(promo.created_at).toLocaleDateString('fr-FR')}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {promo.discount_type === 'percentage'
                              ? `${promo.discount_value}%`
                              : `${promo.discount_value.toLocaleString()} FCFA`
                            }
                          </div>
                          {promo.minimum_amount && (
                            <div className="text-xs text-gray-500">
                              Min: {promo.minimum_amount.toLocaleString()} FCFA
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {promo.used_count}
                            {promo.usage_limit && ` / ${promo.usage_limit}`}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {new Date(promo.valid_from).toLocaleDateString('fr-FR')}
                          </div>
                          <div className="text-sm text-gray-500">
                            au {new Date(promo.valid_until).toLocaleDateString('fr-FR')}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            promo.is_active
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {promo.is_active ? 'Actif' : 'Inactif'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openEditModal(promo)}
                              className="text-blue-600 hover:text-blue-900 cursor-pointer"
                              title="Modifier"
                            >
                              <i className="ri-edit-line text-lg"></i>
                            </button>
                            <button
                              onClick={() => toggleStatus(promo)}
                              className={`cursor-pointer ${
                                promo.is_active ? 'text-orange-600 hover:text-orange-900' : 'text-green-600 hover:text-green-900'
                              }`}
                              title={promo.is_active ? 'Désactiver' : 'Activer'}
                            >
                              <i className={`text-lg ${promo.is_active ? 'ri-pause-line' : 'ri-play-line'}`}></i>
                            </button>
                            <button
                              onClick={() => handleDelete(promo.id, promo.code)}
                              className="text-red-600 hover:text-red-900 cursor-pointer"
                              title="Supprimer"
                            >
                              <i className="ri-delete-bin-line text-lg"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredPromoCodes.length === 0 && (
                <div className="text-center py-12">
                  <i className="ri-coupon-line text-6xl text-gray-300 mb-4"></i>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun code promo trouvé</h3>
                  <p className="text-gray-500">
                    {searchQuery || statusFilter !== 'all'
                      ? 'Essayez de modifier vos filtres'
                      : 'Créez votre premier code promo'
                    }
                  </p>
                </div>
              )}
            </div>
          </div>
        </main>

        {(showCreateModal || showEditModal) && (
          <PromoCodeFormModal
            isEditing={!!editingCode}
            formData={formData}
            setFormData={setFormData}
            formErrors={formErrors}
            onSubmit={handleSubmit}
            onClose={() => {
              setShowCreateModal(false);
              setShowEditModal(false);
            }}
          />
        )}

        {/* Popups pour les alertes et confirmations */}
        <ConfirmDialog
          isOpen={showDeleteConfirm}
          onClose={() => {
            setShowDeleteConfirm(false);
            setDeleteTarget(null);
          }}
          onConfirm={confirmDelete}
          title="Confirmer la suppression"
          message={deleteTarget ? `Êtes-vous sûr de vouloir supprimer le code promo "${deleteTarget.code}" ?` : ''}
          confirmText="Supprimer"
          cancelText="Annuler"
          variant="danger"
        />

        <SuccessDialog
          isOpen={showSuccess}
          onClose={() => setShowSuccess(false)}
          title="Opération réussie"
          message={successMessage}
        />

        <ErrorDialog
          isOpen={showError}
          onClose={() => setShowError(false)}
          title="Erreur"
          message={errorMessage}
        />
      </div>
    </>
  );
}
