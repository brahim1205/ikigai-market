import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { productDiscount, sizedImage, type PublicProduct } from '../../../lib/product';
import type { Product } from '../types';

export default function ProductGallery({ product }: { product: Product }) {
  const [selected, setSelected] = useState(0);
  const images = product.images?.length ? product.images.map((i) => i.path) : product.image ? [product.image] : [];
  const main = images[selected] ?? images[0];
  const discount = productDiscount(product as unknown as PublicProduct);

  return (
    <div className="lg:sticky lg:top-24">
      <div className="relative aspect-square overflow-hidden rounded-3xl bg-gray-100">
        {main ? (
          <img
            src={sizedImage(main, 1000)}
            alt={product.name}
            width={1000}
            height={1000}
            fetchPriority="high"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-gray-400">
            <ImageOff className="h-10 w-10" aria-hidden="true" />
            <span className="text-sm">Photo bientôt disponible</span>
          </div>
        )}
        {discount && (
          <span className="absolute left-4 top-4 rounded-full bg-brand px-3 py-1 text-sm font-bold text-white">
            −{discount} %
          </span>
        )}
      </div>

      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-2 sm:gap-3">
          {images.map((src, index) => (
            <button
              key={src}
              type="button"
              onClick={() => setSelected(index)}
              aria-label={`Voir la photo ${index + 1}`}
              aria-pressed={selected === index}
              className={`aspect-square overflow-hidden rounded-xl bg-gray-100 transition ${
                selected === index ? 'ring-2 ring-gray-900 ring-offset-2' : 'opacity-75 hover:opacity-100'
              }`}
            >
              <img src={sizedImage(src, 200)} alt="" className="h-full w-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
