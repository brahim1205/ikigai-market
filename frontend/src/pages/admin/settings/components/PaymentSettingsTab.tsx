import { PAYMENT_METHOD_TOGGLES, type PaymentToggles } from '../settingsTypes';

interface PaymentSettingsTabProps {
  settings: PaymentToggles;
  onChange: (field: keyof PaymentToggles, value: boolean) => void;
  onSave: () => void;
}

export default function PaymentSettingsTab({ settings, onChange, onSave }: PaymentSettingsTabProps) {
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center">
          <i className="ri-money-dollar-circle-line text-2xl text-white"></i>
        </div>
        <div>
          <h3 className="text-2xl font-bold text-gray-800">Paramètres de Paiement</h3>
          <p className="text-gray-600">Configurez vos méthodes de paiement et passerelles</p>
        </div>
      </div>

      <div className="space-y-6">
        {PAYMENT_METHOD_TOGGLES.map((method) => (
          <div key={method.key} className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 ${method.color} rounded-lg flex items-center justify-center`}>
                  <i className={`${method.icon} text-white`}></i>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-800">{method.label}</h4>
                  <p className="text-sm text-gray-600">{method.description}</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  aria-label={`Activer ${method.label}`}
                  checked={settings[method.key]}
                  onChange={(e) => onChange(method.key, e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand"></div>
              </label>
            </div>
          </div>
        ))}
        <p className="text-sm text-gray-500">
          Les clés PayTech (Orange Money, Wave) se configurent côté serveur
          (variables PAYTECH_API_KEY / PAYTECH_SECRET_KEY), jamais dans cette interface.
        </p>
      </div>

      <div className="flex justify-end pt-6 border-t border-gray-200">
        <button
          onClick={onSave}
          className="px-8 py-3 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors font-medium cursor-pointer whitespace-nowrap"
        >
          <i className="ri-save-line mr-2"></i>
          Sauvegarder les paramètres
        </button>
      </div>
    </div>
  );
}
