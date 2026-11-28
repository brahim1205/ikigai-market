import { useState } from 'react';
import type { Product } from '../types';

export default function ProductGallery({ product }: { product: Product }) {
  const [selectedImage, setSelectedImage] = useState(0);
  const mainSrc = product.images?.[selectedImage]?.path ?? product.image;

  return (
    <div>
      <div className="bg-white rounded-lg sm:rounded-xl shadow-md overflow-hidden mb-3 sm:mb-4">
        <div className="relative w-full h-64 sm:h-80 lg:h-[500px]">
          {product.image ? (
            <img src={mainSrc} alt={product.name} className="w-full h-full object-contain bg-gray-50" loading="lazy" />
          ) : (
            <div className="w-full h-full bg-gray-100 flex items-center justify-center">
              <i className="ri-image-line text-4xl text-gray-400"></i>
            </div>
          )}
          {product.discount && product.discount > 0 ? (
            <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded-full text-xs font-bold">
              -{product.discount}%
            </div>
          ) : null}
        </div>
      </div>

      {product.images && product.images.length > 1 && (
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {product.images.map((image, index) => (
            <button
              key={image.id}
              onClick={() => setSelectedImage(index)}
              aria-label={`Voir la photo ${index + 1}`}
              className={`relative w-full h-16 sm:h-24 bg-white rounded-lg overflow-hidden cursor-pointer transition-all ${
                selectedImage === index ? 'ring-2 ring-brand' : 'hover:ring-2 hover:ring-gray-300'
              }`}
            >
              <img
                src={image.path}
                alt={`${product.name} ${index + 1}`}
                className="w-full h-full object-cover object-top transition-all duration-300"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
