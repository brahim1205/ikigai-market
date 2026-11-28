import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatPricePerUnit } from '../lib/intl';

// Image par défaut si l'image du produit est manquante
const DEFAULT_PRODUCT_IMAGE = 'https://res.cloudinary.com/dcvj1awcb/image/upload/v1738160000/placeholder-product_mbk5jx.png';

interface ProductCardProps {
  product: {
    id: number;
    name: string;
    price: number;
    originalPrice?: number;
    oldPrice?: number;
    discount?: number;
    image: string | null | undefined;
    category: string;
    stock?: number;
    unit: string;
    rating?: number;
    reviews?: number;
  };
  onAddToCart: (productId: number) => void;
  onToggleFavorite: (productId: number) => void;
  isFavorite: boolean;
}

// Skeleton loader pour l'image
function ImageSkeleton() {
  return (
    <div className="w-full h-full bg-gray-200 animate-pulse flex items-center justify-center">
      <i className="ri-image-line text-gray-400 text-2xl"></i>
    </div>
  );
}

export default function ProductCard({ product, onAddToCart, onToggleFavorite, isFavorite }: ProductCardProps) {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Utiliser l'image du produit ou l'image par défaut
  const productImage = product.image || DEFAULT_PRODUCT_IMAGE;
  
  return (
    <div className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group">
      <a href={`/product/${product.id}`} className="block">
        <div className="relative">
          <div className="relative w-full h-64">
            {isLoading && <ImageSkeleton />}
            <img
              src={productImage}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className={`w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300 ${
                isLoading ? 'hidden' : ''
              }`}
              onLoad={() => setIsLoading(false)}
              onError={(e) => {
                // Si l'image échoue, utiliser l'image par défaut
                const target = e.target as HTMLImageElement;
                setIsLoading(false);
                if (target.src !== DEFAULT_PRODUCT_IMAGE) {
                  target.src = DEFAULT_PRODUCT_IMAGE;
                }
              }}
            />
          </div>
          {product.discount && (
            <div className="absolute top-3 left-3 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold whitespace-nowrap">
              -{product.discount}%
            </div>
          )}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleFavorite(product.id);
            }}
            className="absolute top-3 right-3 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-md hover:bg-red-50 transition-colors cursor-pointer"
            aria-label={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            aria-pressed={isFavorite}
          >
            <i className={`${isFavorite ? 'ri-heart-fill text-red-500' : 'ri-heart-line text-gray-700'} text-xl`}></i>
          </button>
        </div>

        <div className="p-4">
          <h3 className="text-base font-semibold text-gray-800 mb-2 line-clamp-2">
            {product.name}
          </h3>

          <div className="flex items-center gap-2 mb-3">
            <div className="flex items-center gap-1">
              <i className="ri-star-fill text-yellow-400 text-sm"></i>
              <span className="text-sm font-medium text-gray-700">{product.rating}</span>
            </div>
            <span className="text-xs text-gray-500">({product.reviews})</span>
          </div>

          <div className="flex flex-col mb-4">
            <span className="text-2xl font-bold text-[#FE7C04]">
              {formatPricePerUnit(product.price, product.unit)}
            </span>
            {product.oldPrice && (
              <span className="text-sm text-gray-400 line-through">
                {formatPricePerUnit(product.oldPrice, product.unit)}
              </span>
            )}
          </div>
        </div>
      </a>

      <div className="px-4 pb-4">
        {error && (
          <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}
        <button
          onClick={() => {
            if (product.stock !== undefined && product.stock <= 0) {
              setError('Ce produit est en rupture de stock');
              return;
            }
            setError(null);
            onAddToCart(product.id);
          }}
          disabled={product.stock !== undefined && product.stock <= 0}
          className="w-full bg-[#FE7C04] text-white py-3 rounded-lg hover:bg-[#E56F03] disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium cursor-pointer whitespace-nowrap"
          aria-label={`Ajouter ${product.name} au panier`}
        >
          <i className="ri-shopping-cart-line mr-2"></i>
          {product.stock !== undefined && product.stock <= 0 ? 'Rupture de stock' : t('products.addToCart')}
        </button>
      </div>
    </div>
  );
}
