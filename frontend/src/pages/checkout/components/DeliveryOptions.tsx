import { DELIVERY_ZONES, getDeliveryFee } from '../deliveryZones';
import RadioCard from './RadioCard';
import SectionCard from './SectionCard';

export interface DeliveryFormData {
  deliveryOption: boolean;
  deliveryZone: string;
  deliveryAddress: string;
  deliveryNotes: string;
}

interface DeliveryOptionsProps {
  formData: DeliveryFormData;
  errors: Record<string, string>;
  onChange: (field: keyof DeliveryFormData, value: string | boolean) => void;
}

const inputClass =
  'w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand focus:border-transparent text-sm';

export default function DeliveryOptions({ formData, errors, onChange }: DeliveryOptionsProps) {
  return (
    <SectionCard icon="ri-truck-line" title="Options de livraison">
      <div className="space-y-4" role="radiogroup" aria-label="Mode de livraison">
        <RadioCard selected={!formData.deliveryOption} onSelect={() => onChange('deliveryOption', false)}>
          <div>
            <span className="font-medium text-gray-800">Retrait en magasin</span>
            <p className="text-sm text-gray-600">Aucun frais de livraison</p>
          </div>
        </RadioCard>

        <RadioCard selected={formData.deliveryOption} onSelect={() => onChange('deliveryOption', true)}>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className="font-medium text-gray-800">Livraison à domicile</span>
              {formData.deliveryZone && (
                <span className="text-sm font-semibold text-brand">
                  +{getDeliveryFee(formData.deliveryZone)} FCFA
                </span>
              )}
            </div>
            <p className="text-sm text-gray-600">Livraison dans un délai de 2-3 jours</p>
          </div>
        </RadioCard>

        {formData.deliveryOption && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <i className="ri-map-pin-line text-brand"></i>
              <span className="text-sm font-medium text-gray-700">Adresse de livraison</span>
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="deliveryZone" className="block text-sm font-medium text-gray-700 mb-2">
                  Zone de livraison <span className="text-red-500">*</span>
                </label>
                <select
                  id="deliveryZone"
                  name="deliveryZone"
                  value={formData.deliveryZone}
                  onChange={(e) => onChange('deliveryZone', e.target.value)}
                  className={inputClass}
                >
                  <option value="">Sélectionnez votre zone</option>
                  {DELIVERY_ZONES.map((zone) => (
                    <option key={zone.value} value={zone.value}>
                      {zone.label} - {zone.fee} FCFA
                    </option>
                  ))}
                </select>
                {errors.deliveryZone && <p className="text-red-500 text-xs mt-1">{errors.deliveryZone}</p>}
              </div>

              <div>
                <label htmlFor="deliveryAddress" className="block text-sm font-medium text-gray-700 mb-2">
                  Adresse précise (optionnel)
                </label>
                <input
                  id="deliveryAddress"
                  type="text"
                  name="deliveryAddress"
                  value={formData.deliveryAddress}
                  onChange={(e) => onChange('deliveryAddress', e.target.value)}
                  className={inputClass}
                  placeholder="Ex: Villa 123, rue de la paix"
                />
              </div>

              <div>
                <label htmlFor="deliveryNotes" className="block text-sm font-medium text-gray-700 mb-2">
                  Instructions de livraison (optionnel)
                </label>
                <textarea
                  id="deliveryNotes"
                  name="deliveryNotes"
                  value={formData.deliveryNotes}
                  onChange={(e) => onChange('deliveryNotes', e.target.value)}
                  rows={3}
                  className={`${inputClass} resize-none`}
                  placeholder="Ex: Sonnez à l'interphone, code d'accès..."
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </SectionCard>
  );
}
