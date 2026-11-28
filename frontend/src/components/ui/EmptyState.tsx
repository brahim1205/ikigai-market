

import { Inbox, ShoppingCart, Heart, Search, Truck } from 'lucide-react';

interface EmptyStateProps {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  secondaryAction,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-12 px-4 ${className}`}>
      <div className="w-20 h-20 flex items-center justify-center rounded-full bg-gray-100 mb-6">
        <Icon className="text-4xl text-gray-400" />
      </div>
      <h3 className="text-xl font-semibold text-gray-900 mb-2">{title}</h3>
      {description && (
        <p className="text-gray-600 text-center max-w-md mb-6">{description}</p>
      )}
      <div className="flex flex-col sm:flex-row gap-3">
        {action && (
          <button
            onClick={action.onClick}
            className="px-6 py-3 bg-[#FF6B35] text-white rounded-lg font-medium hover:bg-[#E56F03] transition-colors cursor-pointer"
          >
            {action.label}
          </button>
        )}
        {secondaryAction && (
          <button
            onClick={secondaryAction.onClick}
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors cursor-pointer"
          >
            {secondaryAction.label}
          </button>
        )}
      </div>
    </div>
  );
}

// Pre-defined empty states for common scenarios
export function EmptyCart() {
  return (
    <EmptyState
      icon={ShoppingCart}
      title="Votre panier est vide"
      description="Découvrez nos produits en promotion et ajoutez-les à votre panier pour commencer vos achats."
      action={{
        label: 'Voir les promotions',
        onClick: () => window.location.href = '/promotions',
      }}
    />
  );
}

export function EmptyWishlist() {
  return (
    <EmptyState
      icon={Heart}
      title="Votre liste de favoris est vide"
      description="Ajoutez des produits à vos favoris pour les retrouver facilement et ne rater aucune promotion."
      action={{
        label: 'Découvrir les produits',
        onClick: () => window.location.href = '/',
      }}
    />
  );
}

export function EmptySearch({ query }: { query?: string }) {
  return (
    <EmptyState
      icon={Search}
      title="Aucun résultat trouvé"
      description={
        query
          ? `Nous n'avons trouvé aucun produit correspondant à "${query}". Essayez une autre recherche.`
          : "Essayez une recherche différente pour trouver ce que vous cherchez."
      }
      action={{
        label: 'Voir toutes les catégories',
        onClick: () => window.location.href = '/categories',
      }}
    />
  );
}

export function EmptyOrders() {
  return (
    <EmptyState
      icon={Truck}
      title="Aucune commande"
      description="Vous n'avez pas encore passé de commande. Découvrez nos produits et commencez vos achats."
      action={{
        label: 'Faire mes achats',
        onClick: () => window.location.href = '/',
      }}
    />
  );
}

export default EmptyState;

