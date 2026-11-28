const STATUS: Record<string, { label: string; className: string }> = {
  delivered: { label: 'Livrée', className: 'text-green-600 bg-green-100' },
  shipped: { label: 'Expédiée', className: 'text-blue-600 bg-blue-100' },
  processing: { label: 'En traitement', className: 'text-yellow-600 bg-yellow-100' },
  pending: { label: 'En attente', className: 'text-orange-600 bg-orange-100' },
  cancelled: { label: 'Annulée', className: 'text-red-600 bg-red-100' },
};

export const getOrderStatus = (status: string) =>
  STATUS[status] ?? { label: status, className: 'text-gray-600 bg-gray-100' };
