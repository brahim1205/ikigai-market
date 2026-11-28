import { Link } from 'react-router-dom';
import { Heart, Plus, ImageOff } from 'lucide-react';
import { useProductActions } from '../../hooks/useProductActions';
import {
  categoryLabel,
  formatPrice,
  isInStock,
  productDiscount,
  productImage,
  productOriginalPrice,
  productPrice,
  sizedImage,
  type PublicProduct,
} from '../../lib/product';

interface ProductTileProps {
  product: PublicProduct;
  /** Badge facultatif affiché sur l'image (ex. « Nouveau », « Sélection ») */
  badge?: string;
  /** Première rangée visible : image chargée en priorité */
  priority?: boolean;
}

/**
 * Carte produit unique du site (accueil, catalogue, promotions, favoris).
 * Le nom est le lien principal, étendu à toute la carte ; favoris et ajout au panier
 * restent des boutons indépendants au-dessus de ce lien.
 */
export default function ProductTile({ product, badge, priority = false }: ProductTileProps) {
  const { addToCart, toggleFavorite, isFavorite } = useProductActions();
  const href = `/product/${product.id}`;
  const image = productImage(product);
  const price = productPrice(product);
  const original = productOriginalPrice(product);
  const discount = productDiscount(product);
  const available = isInStock(product);
  const favorite = isFavorite(product.id);
  const category = categoryLabel(product);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-gray-900/5 transition-shadow duration-200 hover:shadow-lift has-[a.card-link:focus-visible]:outline has-[a.card-link:focus-visible]:outline-2 has-[a.card-link:focus-visible]:outline-offset-2 has-[a.card-link:focus-visible]:outline-gray-900">
      <div className="relative aspect-square overflow-hidden bg-gray-100">
        {image ? (
          <img
            src={sizedImage(image, 480)}
            srcSet={`${sizedImage(image, 320)} 320w, ${sizedImage(image, 480)} 480w, ${sizedImage(image, 720)} 720w`}
            sizes="(min-width: 1024px) 18rem, (min-width: 640px) 33vw, 50vw"
            alt={product.name}
            width={480}
            height={480}
            loading={priority ? undefined : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            decoding="async"
            className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
              available ? '' : 'opacity-60 grayscale-[35%]'
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-gray-400">
            <ImageOff className="h-7 w-7" aria-hidden="true" />
            <span className="text-xs">Photo bientôt disponible</span>
          </div>
        )}

        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {!available ? (
            <span className="rounded-full bg-gray-900/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
              Épuisé
            </span>
          ) : discount ? (
            <span className="rounded-full bg-brand px-2.5 py-1 text-[11px] font-bold text-white">
              −{discount} %
            </span>
          ) : badge ? (
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-gray-800 backdrop-blur">
              {badge}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => toggleFavorite(product)}
          aria-pressed={favorite}
          aria-label={favorite ? `Retirer ${product.name} des favoris` : `Ajouter ${product.name} aux favoris`}
          className="absolute right-2.5 top-2.5 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-gray-700 shadow-card backdrop-blur transition hover:text-brand active:scale-95"
        >
          <Heart className={`h-[18px] w-[18px] ${favorite ? 'fill-brand text-brand' : ''}`} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
        {category && <p className="text-xs font-medium text-gray-500">{category}</p>}
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-gray-900 sm:text-[15px]">
          <Link to={href} className="card-link after:absolute after:inset-0 focus-visible:outline-none">
            {product.name}
          </Link>
        </h3>

        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <p className="min-w-0">
            <span className="block text-[15px] font-bold text-gray-900 sm:text-lg">
              <span className="whitespace-nowrap">{formatPrice(price)}</span>
              <span className="ml-0.5 inline-block text-xs font-medium text-gray-500">/{product.unit}</span>
            </span>
            {original && (
              <span className="block text-xs text-gray-400 line-through">{formatPrice(original)}</span>
            )}
          </p>

          {available ? (
            <button
              type="button"
              onClick={() => addToCart(product)}
              aria-label={`Ajouter ${product.name} au panier`}
              className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand text-white shadow-sm transition hover:bg-brand-hover active:scale-95"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function ProductTileSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-gray-900/5" aria-hidden="true">
      <div className="aspect-square animate-pulse bg-gray-100" />
      <div className="space-y-2 p-4">
        <div className="h-3 w-1/3 animate-pulse rounded bg-gray-100" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-gray-100" />
        <div className="h-5 w-1/2 animate-pulse rounded bg-gray-100" />
      </div>
    </div>
  );
}

/** Grille responsive standard des cartes produit */
export function ProductGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">{children}</div>
  );
}
