import { useState, useEffect } from 'react';
import { useAuthStore } from 'store/useAuthStore';
import { apiRequest } from 'lib/apiClient';
import SEOHead from 'components/SEOHead';
import CommonNavbar from 'components/CommonNavbar';
import { ConfirmDialog, SuccessDialog, ErrorDialog } from 'components/ui/Modal';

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

  const [formData, setFormData] = useState({
    code: '',
    discount_type: 'percentage' as 'percentage' | 'fixed',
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
        minimum_amount: formData.minimum_amount ? parseFloat(formData.minimum_amount) : undefined,
        maximum_discount: formData.maximum_discount ? parseFloat(formData.maximum_discount) : undefined,
        usage_limit: formData.usage_limit ? parseInt(formData.usage_limit) : undefined,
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
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FE7C04]"></div>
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
                  <h1 className="text-3xl font-bold text-gray-800 mb-2">Codes Promo</h1>
                  <p className="text-gray-600">Gérer les codes de réduction et promotions</p>
                </div>
                <button
                  onClick={openCreateModal}
                  className="bg-[#FE7C04] text-white px-6 py-3 rounded-lg hover:bg-[#E56D03] transition-colors font-semibold flex items-center gap-2 cursor-pointer"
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
                      <p className="text-2xl font-bold text-gray-800">{stats.total_codes}</p>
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
                      <p className="text-2xl font-bold text-gray-800">{stats.active_codes}</p>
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
                      <p className="text-2xl font-bold text-gray-800">{stats.total_usage}</p>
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
                      <p className="text-2xl font-bold text-gray-800">{stats.total_discount_given?.toLocaleString() || 0} FCFA</p>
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
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
                  />
                </div>
                <div className="sm:w-48">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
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
                            <div className="w-10 h-10 bg-[#FEF1E1] rounded-full flex items-center justify-center mr-3">
                              <i className="ri-coupon-line text-[#FE7C04]"></i>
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

        {/* Create/Edit Modal */}
        {(showCreateModal || showEditModal) && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-800">
                    {editingCode ? 'Modifier le code promo' : 'Créer un code promo'}
                  </h2>
                  <button
                    onClick={() => {
                      setShowCreateModal(false);
                      setShowEditModal(false);
                    }}
                    className="text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    <i className="ri-close-line text-2xl"></i>
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Code promo <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.code}
                        onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent uppercase font-mono"
                        placeholder="ETE2024"
                      />
                      {formErrors.code && (
                        <p className="text-red-500 text-xs mt-1">{formErrors.code}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Type de remise <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={formData.discount_type}
                        onChange={(e) => setFormData(prev => ({ ...prev, discount_type: e.target.value as 'percentage' | 'fixed' }))}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
                      >
                        <option value="percentage">Pourcentage (%)</option>
                        <option value="fixed">Montant fixe (FCFA)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Valeur de remise <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        value={formData.discount_value}
                        onChange={(e) => setFormData(prev => ({ ...prev, discount_value: e.target.value }))}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
                        placeholder={formData.discount_type === 'percentage' ? '15' : '5000'}
                        min="0"
                        step={formData.discount_type === 'percentage' ? '0.01' : '1'}
                      />
                      {formErrors.discount_value && (
                        <p className="text-red-500 text-xs mt-1">{formErrors.discount_value}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Montant minimum d'achat
                      </label>
                      <input
                        type="number"
                        value={formData.minimum_amount}
                        onChange={(e) => setFormData(prev => ({ ...prev, minimum_amount: e.target.value }))}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
                        placeholder="10000"
                        min="0"
                      />
                      {formErrors.minimum_amount && (
                        <p className="text-red-500 text-xs mt-1">{formErrors.minimum_amount}</p>
                      )}
                    </div>
                  </div>

                  {formData.discount_type === 'percentage' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Remise maximum (FCFA)
                      </label>
                      <input
                        type="number"
                        value={formData.maximum_discount}
                        onChange={(e) => setFormData(prev => ({ ...prev, maximum_discount: e.target.value }))}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
                        placeholder="10000"
                        min="0"
                      />
                      {formErrors.maximum_discount && (
                        <p className="text-red-500 text-xs mt-1">{formErrors.maximum_discount}</p>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Limite d'utilisation
                      </label>
                      <input
                        type="number"
                        value={formData.usage_limit}
                        onChange={(e) => setFormData(prev => ({ ...prev, usage_limit: e.target.value }))}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
                        placeholder="100"
                        min="1"
                      />
                      {formErrors.usage_limit && (
                        <p className="text-red-500 text-xs mt-1">{formErrors.usage_limit}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Statut
                      </label>
                      <div className="flex items-center gap-3 mt-3">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.is_active}
                            onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                            className="w-4 h-4 text-[#FE7C04] border-gray-300 rounded focus:ring-[#FE7C04]"
                          />
                          <span className="text-sm text-gray-700">Actif</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Date de début <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="datetime-local"
                        value={formData.valid_from}
                        onChange={(e) => setFormData(prev => ({ ...prev, valid_from: e.target.value }))}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
                      />
                      {formErrors.valid_from && (
                        <p className="text-red-500 text-xs mt-1">{formErrors.valid_from}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Date de fin <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="datetime-local"
                        value={formData.valid_until}
                        onChange={(e) => setFormData(prev => ({ ...prev, valid_until: e.target.value }))}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent"
                      />
                      {formErrors.valid_until && (
                        <p className="text-red-500 text-xs mt-1">{formErrors.valid_until}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end gap-4 pt-6 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateModal(false);
                        setShowEditModal(false);
                      }}
                      className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-3 bg-[#FE7C04] text-white rounded-lg hover:bg-[#E56D03] transition-colors font-semibold cursor-pointer"
                    >
                      {editingCode ? 'Modifier' : 'Créer'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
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
