import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Star, Truck, Clock, MapPin } from 'lucide-react';
import {
  formatCategoryName,
  formatPrice,
  productOriginalPrice,
  productPrice,
  type PublicProduct,
} from '../../../lib/product';
import type { Product, ProductReview } from '../types';
import QuantityPicker from './QuantityPicker';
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

/** Bloc d'achat : nom, prix, avis, variantes, quantité et boutons. */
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

  const p = product as unknown as PublicProduct;
  const price = productPrice(p);
  const original = productOriginalPrice(p);
  const inStock = product.stock > 0;
  const selection: PurchaseSelection = {
    quantity,
    variant_color: color || undefined,
    variant_size: size || undefined,
    variant_weight: weight || undefined,
  };

  const reviewCount = reviews.length;
  const average = reviewCount ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount : 0;

  return (
    <div>
      {product.category && (
        <Link
          to={`/catalog?category=${product.category.id}`}
          className="text-sm font-medium text-gray-500 hover:text-gray-900"
        >
          {formatCategoryName(product.category.name)}
        </Link>
      )}
      <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{product.name}</h1>

      {reviewCount > 0 && (
        <a href="#avis" className="mt-3 inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
          <span className="font-semibold text-gray-900">{average.toFixed(1)}</span>
          <span>· {reviewCount} avis</span>
        </a>
      )}

      <div className="mt-6 flex items-baseline gap-3">
        <p className="text-3xl font-bold text-gray-900">
          {formatPrice(price)}
          <span className="ml-1 text-base font-medium text-gray-500">/ {product.unit}</span>
        </p>
        {original && <p className="text-lg text-gray-400 line-through">{formatPrice(original)}</p>}
      </div>

      <p className={`mt-3 inline-flex items-center gap-2 text-sm font-medium ${inStock ? 'text-emerald-700' : 'text-gray-500'}`}>
        <span className={`h-2 w-2 rounded-full ${inStock ? 'bg-emerald-500' : 'bg-gray-400'}`} aria-hidden="true" />
        {inStock ? (product.stock <= 5 ? `Plus que ${product.stock} en stock` : 'En stock') : 'Épuisé pour le moment'}
      </p>

      {product.description && <p className="mt-6 leading-relaxed text-gray-700">{product.description}</p>}

      <div className="mt-8 space-y-5">
        <VariantChips label="Couleur" options={product.colors ?? []} selected={color} onSelect={setColor} />
        <VariantChips label="Taille" options={product.sizes ?? []} selected={size} onSelect={setSize} />
        <VariantChips label="Poids" options={product.weights ?? []} selected={weight} onSelect={setWeight} />
      </div>

      {stockError && (
        <p role="alert" className="mt-6 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {stockError}
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-3">
        {inStock && <QuantityPicker value={quantity} max={product.stock} onChange={setQuantity} />}
        <button
          type="button"
          onClick={() => onAddToCart(selection)}
          disabled={!inStock}
          className="order-last inline-flex h-12 min-w-full flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-brand px-6 sm:order-none sm:min-w-[14rem] text-sm font-semibold text-white transition hover:bg-brand-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
        >
          <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
          {inStock ? `Ajouter · ${formatPrice(price * quantity)}` : 'Indisponible'}
        </button>
        <button
          type="button"
          onClick={onToggleFavorite}
          aria-pressed={inWishlist}
          aria-label={inWishlist ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          className="grid h-12 w-12 place-items-center rounded-full bg-white text-gray-700 ring-1 ring-gray-900/15 transition hover:text-brand"
        >
          <Heart className={`h-5 w-5 ${inWishlist ? 'fill-brand text-brand' : ''}`} aria-hidden="true" />
        </button>
      </div>

      {inStock && (
        <button
          type="button"
          onClick={() => onBuyNow(selection)}
          className="mt-3 h-12 w-full rounded-full bg-gray-900 text-sm font-semibold text-white transition hover:bg-gray-800"
        >
          Acheter maintenant
        </button>
      )}

      <ul className="mt-8 divide-y divide-gray-100 rounded-2xl bg-white text-sm ring-1 ring-gray-900/5">
        <li className="flex items-center gap-3 px-4 py-3.5">
          <Truck className="h-5 w-5 text-gray-400" aria-hidden="true" />
          Livraison à domicile à Dakar et environs
        </li>
        <li className="flex items-center gap-3 px-4 py-3.5">
          <Clock className="h-5 w-5 text-gray-400" aria-hidden="true" />
          Livré sous 24 à 48 h
        </li>
        <li className="flex items-center gap-3 px-4 py-3.5">
          <MapPin className="h-5 w-5 text-gray-400" aria-hidden="true" />
          Retrait possible à Guédiawaye, Cité Serigne Saliou
        </li>
      </ul>
    </div>
  );
}
