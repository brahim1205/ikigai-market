import { useNavigate } from 'react-router-dom';
import { useWishlistStore } from '../../store/useWishlistStore';
import { useCartStore } from '../../store/useCartStore';
import SEOHead from '../../components/SEOHead';
import CommonNavbar from '../../components/CommonNavbar';

export default function WishlistPage() {
  const navigate = useNavigate();
  const { items: wishlist, removeItem } = useWishlistStore();
  const { addItem } = useCartStore();

  const handleRemoveFromWishlist = async (productId: number) => {
    await removeItem(productId);
  };

  const handleAddToCart = async (product: any) => {
    const cartItem = {
      product_id: product.product_id,
      product_name: product.product_name,
      product_price: product.product_price,
      product_image: product.product_image,
      product_category: product.product_category,
      product_unit: 'pièce',
      quantity: 1
    };
    await addItem(cartItem, 1);
  };

  return (
    <>
      <SEOHead
        title="Mes Favoris - Épicerie en ligne"
        description="Retrouvez tous vos produits favoris"
        keywords="favoris, wishlist, produits préférés, épicerie"
      />

      <div className="min-h-screen bg-gray-50">
        <CommonNavbar />

        <main className="max-w-7xl mx-auto px-4 pt-20 sm:pt-24 lg:pt-28 pb-12">
          <div className="mb-8">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-gray-600 hover:text-orange-600 transition-colors mb-4 cursor-pointer whitespace-nowrap"
            >
              <i className="ri-arrow-left-line text-xl"></i>
              <span className="font-medium">Retour</span>
            </button>
            
            <h1 className="text-4xl font-bold text-gray-800 mb-2">Mes Favoris</h1>
            <p className="text-gray-600">
              {wishlist.length} {wishlist.length > 1 ? 'produits' : 'produit'} dans votre liste
            </p>
          </div>

          {wishlist.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <div className="w-24 h-24 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <i className="ri-heart-line text-5xl text-orange-600"></i>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-3">Votre liste de favoris est vide</h2>
              <p className="text-gray-600 mb-6">Ajoutez des produits à vos favoris pour les retrouver facilement !</p>
              <button
                onClick={() => navigate('/')}
                className="bg-orange-600 text-white px-8 py-3 rounded-lg hover:bg-orange-700 transition-colors font-medium cursor-pointer whitespace-nowrap"
              >
                Découvrir nos produits
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {wishlist.map((product) => (
                <div
                  key={product.product_id}
                  className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group"
                >
                  <a href={`/product/${product.product_id}`} className="block">
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleRemoveFromWishlist(product.product_id);
                        }}
                        className="absolute top-2 right-2 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center text-red-500 hover:bg-red-50 transition-colors z-10 cursor-pointer"
                      >
                        <i className="ri-heart-fill text-xl"></i>
                      </button>
                      
                      
                      <div className="relative w-full h-48">
                        <img
                          src={product.product_image}
                          alt={product.product_name}
                          loading="lazy"
                          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    </div>
                    
                    <div className="p-4">
                      <span className="text-xs text-gray-500 mb-1 block">
                        {(() => {
                          const cat = product.product_category;
                          if (!cat) return 'Non catégorisé';
                          if (typeof cat === 'string') return cat;
                          if (typeof cat === 'object' && 'name' in cat) return (cat as {name: string}).name;
                          return 'Non catégorisé';
                        })()}
                      </span>
                      <h3 className="text-base font-semibold text-gray-800 mb-2 line-clamp-2">{product.product_name}</h3>
                      
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-xl font-bold text-orange-600">{(product.product_price || 0).toLocaleString()} CFA</span>
                      </div>
                    </div>
                  </a>
                  
                  <div className="px-4 pb-4">
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        handleAddToCart(product);
                      }}
                      className="w-full bg-orange-600 text-white py-2 rounded-lg hover:bg-orange-700 transition-colors font-medium cursor-pointer whitespace-nowrap flex items-center justify-center gap-2"
                    >
                      <i className="ri-shopping-cart-line"></i>
                      Ajouter au panier
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </>
  );
}
