import { useState } from 'react';
import { formatPricePerUnit } from '../../../lib/intl';
import type { Product, ProductReview } from '../types';
import QuantityPicker from './QuantityPicker';
import RatingSummary from './RatingSummary';
import VariantChips from './VariantChips';

export interface PurchaseSelection {
  quantity: number;
  variant_color?: string;
  variant_size?: string;
  variant_weight?: string;
}

interface PurchasePanelProps {
  product: Product;
  reviews: ProductReview[];
  inWishlist: boolean;
  stockError: string | null;
  onToggleFavorite: () => void;
  onAddToCart: (selection: PurchaseSelection) => void;
  onBuyNow: (selection: PurchaseSelection) => void;
}

/** Bloc d'achat : prix, avis, stock, variantes, quantité et boutons. */
export default function PurchasePanel({
  product,
  reviews,
  inWishlist,
  stockError,
  onToggleFavorite,
  onAddToCart,
  onBuyNow,
}: PurchasePanelProps) {
  const [quantity, setQuantity] = useState(1);
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [weight, setWeight] = useState('');

  const inStock = product.stock > 0;
  const selection: PurchaseSelection = {
    quantity,
    variant_color: color || undefined,
    variant_size: size || undefined,
    variant_weight: weight || undefined,
  };
  const lineTotal = (product.price * quantity).toLocaleString('fr-FR');

  return (
    <div className="bg-white rounded-lg sm:rounded-xl shadow-md p-4 sm:p-6">
      <div className="flex items-start justify-between mb-3 sm:mb-4">
        <div>
          <h1 className="text-xl sm:text-3xl font-bold text-gray-800 mb-1 sm:mb-2">{product.name}</h1>
          <p className="text-sm sm:text-base text-gray-600">{product.unit}</p>
        </div>
        <button
          onClick={onToggleFavorite}
          aria-label={inWishlist ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          aria-pressed={inWishlist}
          className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-100 rounded-full flex items-center justify-center hover:bg-red-50 transition-colors cursor-pointer flex-shrink-0"
        >
          <i className={`${inWishlist ? 'ri-heart-fill text-red-500' : 'ri-heart-line text-gray-700'} text-xl sm:text-2xl`}></i>
        </button>
      </div>

      <div className="border-t border-b border-gray-200 py-3 sm:py-4 mb-4 sm:mb-6">
        <div className="flex items-baseline gap-2 sm:gap-3 mb-1 sm:mb-2">
          <span className="text-2xl sm:text-4xl font-bold text-brand">{formatPricePerUnit(product.price, product.unit)}</span>
          {product.original_price && product.original_price > product.price && (
            <span className="text-base sm:text-xl text-gray-400 line-through">
              {formatPricePerUnit(product.original_price, product.unit)}
            </span>
          )}
        </div>
      </div>

      <RatingSummary reviews={reviews} />

      <div className="mb-4 sm:mb-6">
        <div className="flex items-center gap-2 mb-3 sm:mb-4">
          {inStock ? (
            <>
              <i className="ri-checkbox-circle-fill text-green-500 text-lg sm:text-xl"></i>
              <span className="text-green-600 font-medium text-sm sm:text-base">En stock ({product.stock} disponibles)</span>
            </>
          ) : (
            <>
              <i className="ri-close-circle-fill text-red-500 text-lg sm:text-xl"></i>
              <span className="text-red-600 font-medium text-sm sm:text-base">Rupture de stock</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 mb-2 text-sm sm:text-base">
          <i className="ri-truck-line text-brand text-lg sm:text-xl"></i>
          <span className="text-gray-700">Livraison disponible</span>
        </div>

        <div className="flex items-center gap-2 text-sm sm:text-base">
          <i className="ri-time-line text-brand text-lg sm:text-xl"></i>
          <span className="text-gray-700">Livraison sous 24-48h</span>
        </div>
      </div>

      <div className="mb-4 sm:mb-6">
        <VariantChips
          label="Couleur"
          options={product.colors ?? []}
          selected={color}
          onSelect={setColor}
          activeClass="bg-brand text-white border-brand"
          hoverClass="hover:border-brand"
        />
        <VariantChips
          label="Taille"
          options={product.sizes ?? []}
          selected={size}
          onSelect={setSize}
          activeClass="bg-blue-500 text-white border-blue-500"
          hoverClass="hover:border-blue-500"
        />
        <VariantChips
          label="Poids"
          options={product.weights ?? []}
          selected={weight}
          onSelect={setWeight}
          activeClass="bg-green-500 text-white border-green-500"
          hoverClass="hover:border-green-500"
        />
      </div>

      {inStock && <QuantityPicker value={quantity} max={product.stock} onChange={setQuantity} />}

      {stockError && (
        <div role="alert" className="mb-2 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center justify-between">
            <p className="text-red-600 text-sm">{stockError}</p>
            {stockError.includes('Erreur') && (
              <button
                onClick={() => onAddToCart(selection)}
                className="ml-2 px-3 py-1 bg-red-100 text-red-700 text-sm rounded hover:bg-red-200 transition-colors cursor-pointer"
              >
                <i className="ri-refresh-line mr-1"></i>
                Réessayer
              </button>
            )}
          </div>
        </div>
      )}

      <button
        onClick={() => onAddToCart(selection)}
        disabled={!inStock}
        className="w-full bg-brand text-white py-3 sm:py-4 rounded-lg hover:bg-brand-hover disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-semibold text-sm sm:text-lg mb-2 sm:mb-3 cursor-pointer whitespace-nowrap"
      >
        <i className="ri-shopping-cart-line mr-1 sm:mr-2"></i>
        <span className="hidden sm:inline">{inStock ? `Ajouter au panier - ${lineTotal} CFA` : 'Rupture de stock'}</span>
        <span className="sm:hidden">{inStock ? `Ajouter - ${lineTotal} CFA` : 'Rupture de stock'}</span>
      </button>

      <button
        onClick={() => onBuyNow(selection)}
        disabled={!inStock}
        className="w-full bg-gray-100 text-gray-800 py-3 sm:py-4 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-semibold cursor-pointer whitespace-nowrap text-sm sm:text-base"
      >
        <i className="ri-flashlight-line mr-1 sm:mr-2"></i>
        Acheter maintenant
      </button>
    </div>
  );
}
