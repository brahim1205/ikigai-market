import { DELIVERY_ZONES, getDeliveryFee } from '../deliveryZones';
import { Field, Select, TextArea, TextInput } from '../../../components/ui/Form';
import { formatPrice } from '../../../lib/product';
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
  /** Retrait en boutique proposé (réglage admin « Retrait en boutique ») */
  pickupAvailable?: boolean;
}

export default function DeliveryOptions({ formData, errors, onChange, pickupAvailable = true }: DeliveryOptionsProps) {
  return (
    <SectionCard step={1} title="Livraison">
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="sr-only">Mode de réception</legend>
        {pickupAvailable && (
          <RadioCard name="delivery" value="pickup" selected={!formData.deliveryOption} onSelect={() => onChange('deliveryOption', false)}>
            <p className="font-semibold text-gray-900">Retrait en boutique</p>
            <p className="text-sm text-gray-500">Gratuit · Guédiawaye, paiement sur place</p>
          </RadioCard>
        )}
        <RadioCard name="delivery" value="home" selected={formData.deliveryOption} onSelect={() => onChange('deliveryOption', true)}>
          <p className="font-semibold text-gray-900">Livraison à domicile</p>
          <p className="text-sm text-gray-500">
            {formData.deliveryZone ? `${formatPrice(getDeliveryFee(formData.deliveryZone))} · ` : 'Selon la zone · '}
            sous 24 à 48 h
          </p>
        </RadioCard>
      </fieldset>

      {formData.deliveryOption && (
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <Field label="Zone de livraison" error={errors.deliveryZone} className="sm:col-span-2">
            {(ids) => (
              <Select {...ids} name="deliveryZone" value={formData.deliveryZone} onChange={(e) => onChange('deliveryZone', e.target.value)} required>
                <option value="">Choisissez votre zone</option>
                {DELIVERY_ZONES.map((zone) => (
                  <option key={zone.value} value={zone.value}>
                    {zone.label} · {formatPrice(zone.fee)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Adresse précise" optional className="sm:col-span-2">
            {(ids) => (
              <TextInput
                {...ids}
                name="deliveryAddress"
                autoComplete="street-address"
                value={formData.deliveryAddress}
                onChange={(e) => onChange('deliveryAddress', e.target.value)}
                placeholder="Quartier, rue, numéro de villa, point de repère"
              />
            )}
          </Field>
          <Field label="Instructions pour le livreur" optional className="sm:col-span-2">
            {(ids) => (
              <TextArea
                {...ids}
                name="deliveryNotes"
                rows={3}
                value={formData.deliveryNotes}
                onChange={(e) => onChange('deliveryNotes', e.target.value)}
                placeholder="Ex. appeler en arrivant, portail bleu…"
              />
            )}
          </Field>
        </div>
      )}
    </SectionCard>
  );
}
