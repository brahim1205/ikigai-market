import { Store } from 'lucide-react';
import type { PaymentMethodOption } from '../deliveryZones';
import RadioCard from './RadioCard';
import SectionCard from './SectionCard';

interface PaymentMethodPickerProps {
  enabled: boolean;
  methods: PaymentMethodOption[];
  selected: string;
  onSelect: (id: string) => void;
}

export default function PaymentMethodPicker({ enabled, methods, selected, onSelect }: PaymentMethodPickerProps) {
  return (
    <SectionCard step={2} title="Paiement">
      {!enabled ? (
        <p className="flex items-center gap-3 rounded-2xl bg-gray-50 px-4 py-4 text-sm text-gray-700">
          <Store className="h-5 w-5 shrink-0 text-gray-400" aria-hidden="true" />
          Vous réglez sur place, au moment du retrait en boutique.
        </p>
      ) : methods.length === 0 ? (
        <p className="text-sm text-gray-600">
          Le paiement en ligne est momentanément indisponible. Choisissez le retrait en boutique.
        </p>
      ) : (
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="sr-only">Moyen de paiement</legend>
          {methods.map((method) => (
            <RadioCard key={method.id} name="payment" value={method.id} selected={selected === method.id} onSelect={() => onSelect(method.id)}>
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white ring-1 ring-gray-900/10">
                  {method.image ? (
                    <img src={method.image} alt="" className="h-6 w-6 object-contain" />
                  ) : (
                    <i className={`${method.icon} text-xl text-gray-700`} aria-hidden="true" />
                  )}
                </span>
                <span>
                  <span className="block font-semibold text-gray-900">{method.name}</span>
                  <span className="block text-sm text-gray-500">{method.description}</span>
                </span>
              </div>
            </RadioCard>
          ))}
        </fieldset>
      )}
    </SectionCard>
  );
}
