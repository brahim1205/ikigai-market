import type { ProductReview } from '../types';
import Stars from './Stars';

export default function ReviewList({ reviews, loading }: { reviews: ProductReview[]; loading: boolean }) {
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-2">Avis clients</h2>
        <p className="text-gray-600 text-sm sm:text-base">Consultez les retours d'expérience sur ce produit.</p>
      </div>

      <div className="space-y-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="bg-gray-50 border border-gray-100 rounded-2xl p-5 animate-pulse">
              <div className="flex gap-1 mb-3">
                {Array.from({ length: 5 }).map((__, starIndex) => (
                  <div key={starIndex} className="w-4 h-4 bg-gray-200 rounded-full" />
                ))}
              </div>
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded w-2/3" />
                <div className="h-4 bg-gray-200 rounded w-full" />
                <div className="h-4 bg-gray-200 rounded w-5/6" />
              </div>
            </div>
          ))
        ) : reviews.length === 0 ? (
          <div className="bg-gray-50 border border-dashed border-gray-200 rounded-2xl p-6 text-center">
            <i className="ri-chat-1-line text-3xl text-gray-300 mb-3"></i>
            <p className="text-gray-600">Aucun avis pour le moment. Soyez le premier à donner votre avis.</p>
          </div>
        ) : (
          reviews.map((review) => (
            <article key={review.id} className="bg-gray-50 border border-gray-100 rounded-2xl p-5">
              <div className="flex items-center justify-between gap-4 mb-3">
                <div>
                  <p className="font-semibold text-gray-800">{review.customer_name || 'Client IKIGAÏ'}</p>
                  <p className="text-xs text-gray-500">
                    {review.created_at ? new Date(review.created_at).toLocaleDateString('fr-FR') : 'Avis récent'}
                    {review.is_verified ? ' • Achat vérifié' : ''}
                  </p>
                </div>
                <Stars value={review.rating} />
              </div>

              {review.title ? <h3 className="font-medium text-brand mb-2">{review.title}</h3> : null}
              <p className="text-gray-700 leading-relaxed">{review.comment}</p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
