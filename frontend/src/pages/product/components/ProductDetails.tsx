import { formatPricePerUnit } from '../../../lib/intl';
import type { Product } from '../types';

/** Description et cartes d'informations (produit, livraison, qualité). */
export default function ProductDetails({ product }: { product: Product }) {
  return (
    <>
    {/* Description - Affichée en premier */}
    {product.description && (
      <div className="bg-white py-12 sm:py-16 border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8 sm:mb-10">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-purple-500 to-purple-600 rounded-2xl mb-4 shadow-lg">
                <i className="ri-file-text-line text-white text-2xl"></i>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-3">
                Description du produit
              </h2>
              <p className="text-gray-600 text-sm sm:text-base max-w-2xl mx-auto">
                Voici les caractéristiques détaillées de ce produit
              </p>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-white rounded-2xl p-6 sm:p-8 shadow-lg border border-purple-100">
              <p className="text-gray-700 leading-relaxed text-base sm:text-lg">{product.description}</p>
            </div>
          </div>
        </div>
      </div>
    )}

    {/* Product Details Section */}
    <div className="bg-gradient-to-br from-brand/5 via-white to-brand/5 py-12 sm:py-16 border-t border-brand/10">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
        <div className="text-center mb-8 sm:mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-brand to-brand-hover rounded-2xl mb-4 shadow-lg">
            <i className="ri-information-line text-white text-2xl"></i>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-3">
            Détails du produit
          </h2>
          <p className="text-gray-600 text-sm sm:text-base max-w-2xl mx-auto">
            Découvrez toutes les informations importantes sur ce produit
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {/* Product Info Card */}
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-brand/10 rounded-xl flex items-center justify-center">
                <i className="ri-shopping-bag-3-line text-brand text-xl"></i>
              </div>
              <h3 className="text-lg font-bold text-gray-800">Informations</h3>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Prix unitaire</span>
                <span className="font-semibold text-brand">{formatPricePerUnit(product.price, product.unit)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Stock disponible</span>
                <span className="font-semibold text-green-600">{product.stock}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Catégorie</span>
                <span className="font-semibold">{product.category?.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Unité de vente</span>
                <span className="font-semibold">{product.unit}</span>
              </div>
            </div>
          </div>

          {/* Delivery Info Card */}
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
                <i className="ri-truck-line text-blue-500 text-xl"></i>
              </div>
              <h3 className="text-lg font-bold text-gray-800">Livraison</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <i className="ri-check-line text-green-500"></i>
                <span className="text-sm text-gray-700">Service de livraison disponible</span>
              </div>
              <div className="flex items-center gap-3">
                <i className="ri-check-line text-green-500"></i>
                <span className="text-sm text-gray-700">Livraison sous 24-48h</span>
              </div>
              <div className="flex items-center gap-3">
                <i className="ri-check-line text-green-500"></i>
                <span className="text-sm text-gray-700">Zone de livraison: Dakar et environs</span>
              </div>
            </div>
          </div>

          {/* Quality Assurance Card */}
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center">
                <i className="ri-shield-check-line text-green-500 text-xl"></i>
              </div>
              <h3 className="text-lg font-bold text-gray-800">Qualité</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <i className="ri-check-line text-green-500"></i>
                <span className="text-sm text-gray-700">Produits frais et de qualité</span>
              </div>
              <div className="flex items-center gap-3">
                <i className="ri-check-line text-green-500"></i>
                <span className="text-sm text-gray-700">Contrôle qualité rigoureux</span>
              </div>
              <div className="flex items-center gap-3">
                <i className="ri-check-line text-green-500"></i>
                <span className="text-sm text-gray-700">Agriculture durable</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
    </>
  );
}
