import type { Campaign, HomePromoConfig } from '../../../../services/marketingService';
import { defaultHomePromoConfig, type CampaignFormValues } from '../campaignForm';

interface CampaignFormModalProps {
  mode: 'create' | 'edit';
  values: CampaignFormValues;
  onChange: (patch: Partial<CampaignFormValues>) => void;
  onPromoChange: (patch: Partial<HomePromoConfig>) => void;
  onSubmit: () => void;
  onClose: () => void;
}

/** Formulaire de campagne, partagé entre la création et la modification. */
export default function CampaignFormModal({
  mode,
  values,
  onChange,
  onPromoChange,
  onSubmit,
  onClose,
}: CampaignFormModalProps) {
  const isEdit = mode === 'edit';
  const promo: HomePromoConfig = { ...defaultHomePromoConfig, ...values.home_promo_config };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-50 px-4 py-6">
      <div className="mx-auto w-full max-w-4xl rounded-xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">
          {isEdit ? 'Modifier la campagne' : 'Nouvelle campagne'}
        </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <i className="ri-close-line text-2xl"></i>
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nom de la campagne *
            </label>
            <input
              type="text"
              value={values.name}
              onChange={(e) => onChange({ name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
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
                value={values.type}
                onChange={(e) => onChange({ type: e.target.value as Campaign['type'] })}
                className="w-full px-3 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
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
                value={values.status}
                onChange={(e) => onChange({ status: e.target.value as Campaign['status'] })}
                className="w-full px-3 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
              >
                <option value="draft">Brouillon</option>
                <option value="scheduled">Programmée</option>
                <option value="sent">Envoyée</option>
                {isEdit && <option value="cancelled">Annulée</option>}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Audience cible
              </label>
              <select
                value={values.target_audience}
                onChange={(e) => onChange({ target_audience: e.target.value as Campaign['target_audience'] })}
                className="w-full px-3 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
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

          {values.target_audience === 'home_promo' ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Titre visible
                </label>
                <input
                  type="text"
                  value={values.subject ?? ''}
                  onChange={(e) => onChange({ subject: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="Ex: Promo flash sur les fruits de mer"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={promo.description}
                  onChange={(e) =>
                    onPromoChange({ description: e.target.value })
                  }
                  rows={3}
                  className="w-full px-3 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="Texte affiché dans la bande promo..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prix initial</label>
                <input
                  type="text"
                  value={promo.oldPrice}
                  onChange={(e) =>
                    onPromoChange({ oldPrice: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="12 000 CFA"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prix promo</label>
                <input
                  type="text"
                  value={promo.newPrice}
                  onChange={(e) =>
                    onPromoChange({ newPrice: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="9 000 CFA"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Remise</label>
                <input
                  type="text"
                  value={promo.discount}
                  onChange={(e) =>
                    onPromoChange({ discount: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="-25%"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Code promo</label>
                <input
                  type="text"
                  value={promo.code}
                  onChange={(e) =>
                    onPromoChange({ code: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="IKIGAI25"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Texte du bouton</label>
                <input
                  type="text"
                  value={promo.ctaLabel}
                  onChange={(e) =>
                    onPromoChange({ ctaLabel: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="Voir l’offre"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Lien du bouton</label>
                <input
                  type="text"
                  value={values.link_url ?? ''}
                  onChange={(e) => onChange({ link_url: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                  placeholder="/promotions"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Fin de l’offre</label>
                <input
                  type="datetime-local"
                  value={values.scheduled_at ?? ''}
                  onChange={(e) => onChange({ scheduled_at: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                />
              </div>
            </div>
          ) : (values.type === 'email' || values.type === 'sms') ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {values.type === 'email' ? 'Sujet' : 'Message'}
              </label>
              <input
                type="text"
                value={values.subject ?? ''}
                onChange={(e) => onChange({ subject: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                placeholder={values.type === 'email' ? 'Sujet de l\'email' : 'Texte du SMS'}
              />
            </div>
          ) : null}

          {values.target_audience !== 'home_promo' && values.type === 'email' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Contenu
              </label>
              <textarea
                value={values.content ?? ''}
                onChange={(e) => onChange({ content: e.target.value })}
                rows={4}
                className="w-full px-3 py-2 rounded-xl border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
                placeholder="Contenu de l'email..."
              />
            </div>
          )}
        </div>

        <div className="flex space-x-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors border-0 bg-white ring-1 ring-inset ring-gray-900/15 focus:outline-none focus:ring-2 focus:ring-gray-900"
          >
            Annuler
          </button>
          <button
            onClick={onSubmit}
            className="flex-1 px-4 py-2 bg-gray-900 text-white rounded-full hover:bg-gray-800 transition-colors"
          >
            {isEdit ? 'Modifier' : 'Créer'}
          </button>
        </div>
      </div>
    </div>
  );
}
