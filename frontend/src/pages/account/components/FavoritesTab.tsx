import { useWishlistStore } from '../../../store/useWishlistStore';
import { useCartStore } from '../../../store/useCartStore';
import { formatPricePerUnit } from '../../../lib/intl';
import { EmptyState } from './TabStates';

/** Favoris réels de l'utilisateur (wishlist), et non plus une liste factice. */
export default function FavoritesTab() {
  const { items, removeItem } = useWishlistStore();
  const { addItem } = useCartStore();

  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Mes Favoris</h2>

      {items.length === 0 ? (
        <EmptyState
          icon="ri-heart-line"
          title="Aucun favori"
          message="Ajoutez des produits à vos favoris pour les retrouver ici."
          actionLabel="Découvrir les produits"
          actionPath="/catalog"
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <div key={item.product_id} className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow group">
              <div className="relative w-full h-48">
                <a href={`/product/${item.product_id}`}>
                  <img
                    src={item.product_image}
                    alt={item.product_name}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                  />
                </a>
                <button
                  onClick={() => removeItem(item.product_id)}
                  aria-label={`Retirer ${item.product_name} des favoris`}
                  className="absolute top-3 right-3 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-md hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <i className="ri-heart-fill text-xl text-red-500"></i>
                </button>
              </div>

              <div className="p-4">
                <h3 className="text-sm font-semibold text-gray-800 mb-2 line-clamp-2">{item.product_name}</h3>
                <p className="text-lg font-bold text-brand mb-3">
                  {formatPricePerUnit(item.product_price, item.product_unit)}
                </p>
                <button
                  onClick={() =>
                    addItem(
                      {
                        product_id: item.product_id,
                        product_name: item.product_name,
                        product_price: item.product_price,
                        product_image: item.product_image,
                        product_category: item.product_category,
                        product_unit: item.product_unit,
                      },
                      1
                    )
                  }
                  className="w-full bg-brand text-white py-2 rounded-lg hover:bg-brand-hover transition-colors font-medium cursor-pointer whitespace-nowrap text-sm"
                >
                  <i className="ri-shopping-cart-line mr-1"></i>
                  Ajouter au panier
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
