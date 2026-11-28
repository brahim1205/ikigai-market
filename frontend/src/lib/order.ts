// Libellés et couleurs des statuts de commande et de paiement, communs au compte client,
// à la confirmation et au détail de commande.

type Badge = { label: string; className: string };

const ORDER_STATUS: Record<string, Badge> = {
  pending: { label: 'En attente', className: 'bg-gray-100 text-gray-700' },
  processing: { label: 'En préparation', className: 'bg-amber-50 text-amber-800' },
  shipped: { label: 'En livraison', className: 'bg-sky-50 text-sky-700' },
  delivered: { label: 'Livrée', className: 'bg-emerald-50 text-emerald-700' },
  cancelled: { label: 'Annulée', className: 'bg-red-50 text-red-700' },
};

const PAYMENT_STATUS: Record<string, Badge> = {
  pending: { label: 'En attente', className: 'bg-gray-100 text-gray-700' },
  processing: { label: 'En cours', className: 'bg-sky-50 text-sky-700' },
  completed: { label: 'Payé', className: 'bg-emerald-50 text-emerald-700' },
  failed: { label: 'Échoué', className: 'bg-red-50 text-red-700' },
  cancelled: { label: 'Annulé', className: 'bg-gray-100 text-gray-700' },
  refunded: { label: 'Remboursé', className: 'bg-violet-50 text-violet-700' },
};

const PAYMENT_METHOD: Record<string, string> = {
  orange_money: 'Orange Money',
  wave: 'Wave',
  cash_on_delivery: 'Paiement sur place',
  bank_transfer: 'Virement bancaire',
};

const fallback = (value: string): Badge => ({ label: value || '—', className: 'bg-gray-100 text-gray-700' });

export const orderStatus = (status: string): Badge => ORDER_STATUS[status] ?? fallback(status);
export const paymentStatus = (status: string): Badge => PAYMENT_STATUS[status] ?? fallback(status);
export const paymentMethodLabel = (method: string): string => PAYMENT_METHOD[method] ?? method;

/** Numéro de commande lisible : « ORD-… » tel quel, les anciens UUID raccourcis à 8 caractères. */
export const shortOrderId = (id: string): string =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(id) ? id.slice(0, 8).toUpperCase() : id;
