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
  if (!enabled) {
    return (
      <div className="bg-gray-50 rounded-xl p-6 text-center">
        <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-3">
          <i className="ri-lock-line text-xl text-gray-400"></i>
        </div>
        <p className="text-gray-500 text-sm">
          Sélectionnez d'abord la livraison à domicile pour voir les méthodes de paiement
        </p>
      </div>
    );
  }

  return (
    <SectionCard icon="ri-bank-card-line" title="Méthode de paiement">
      {methods.length === 0 ? (
        <p className="text-sm text-gray-600">
          Aucun paiement en ligne n'est disponible pour le moment. Choisissez le retrait en magasin.
        </p>
      ) : (
        <div className="space-y-4" role="radiogroup" aria-label="Méthode de paiement">
          {methods.map((method) => (
            <RadioCard key={method.id} selected={selected === method.id} onSelect={() => onSelect(method.id)}>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center border border-gray-200">
                  {method.image ? (
                    <img src={method.image} alt={method.name} className="w-8 h-8 object-contain" />
                  ) : (
                    <i className={`${method.icon} text-2xl text-brand`}></i>
                  )}
                </div>
                <div>
                  <span className="font-medium text-gray-800">{method.name}</span>
                  <p className="text-sm text-gray-600">{method.description}</p>
                </div>
              </div>
            </RadioCard>
          ))}
        </div>
      )}
    </SectionCard>
  );
}
