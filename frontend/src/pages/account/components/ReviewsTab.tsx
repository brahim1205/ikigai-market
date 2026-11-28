import { useEffect, useState } from 'react';
import { usePopup } from '@/hooks/usePopup';
import { apiRequest } from '../../../lib/apiClient';
import { EmptyState, TabSpinner } from './TabStates';

interface AccountReview {
  id: string;
  rating: number;
  title?: string | null;
  comment?: string | null;
  is_verified?: boolean;
  created_at?: string;
  product?: { id: number; name: string; image?: string };
}

export default function ReviewsTab() {
  const { showInfo, showError } = usePopup();
  const [reviews, setReviews] = useState<AccountReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ data?: AccountReview[] }>('/client/reviews')
      .then((res) => setReviews(res.data || []))
      .catch(() => setReviews([]))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (reviewId: string) => {
    if (!window.confirm('Voulez-vous vraiment supprimer cet avis ?')) return;

    try {
      setDeletingId(reviewId);
      await apiRequest(`/client/reviews/${reviewId}`, { method: 'DELETE' });
      setReviews((prev) => prev.filter((review) => review.id !== reviewId));
      showInfo('Succès', 'Votre avis a été supprimé.');
    } catch {
      showError('Erreur', "Impossible de supprimer l'avis.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Mes avis</h2>

      {loading ? (
        <TabSpinner />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon="ri-chat-quote-line"
          title="Aucun avis publié"
          message="Vos avis sur les produits apparaîtront ici."
          actionLabel="Voir les produits"
          actionPath="/catalog"
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <article key={review.id} className="border border-gray-100 rounded-2xl p-5 bg-gray-50">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-center gap-3">
                  {review.product?.image ? (
                    <img src={review.product.image} alt={review.product.name} className="w-14 h-14 rounded-xl object-cover" />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-gray-200 flex items-center justify-center text-gray-400">
                      <i className="ri-image-line text-xl"></i>
                    </div>
                  )}
                  <div>
                    <a href={`/product/${review.product?.id}`} className="font-semibold text-gray-800 hover:text-brand">
                      {review.product?.name || 'Produit'}
                    </a>
                    <p className="text-xs text-gray-500">
                      {review.created_at ? new Date(review.created_at).toLocaleDateString('fr-FR') : 'Avis récent'}
                      {review.is_verified ? ' • Achat vérifié' : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1" aria-label={`${review.rating} sur 5`}>
                  {Array.from({ length: 5 }).map((_, index) => (
                    <i
                      key={index}
                      className={`${index < review.rating ? 'ri-star-fill text-yellow-400' : 'ri-star-line text-gray-300'} text-base`}
                    ></i>
                  ))}
                </div>
              </div>

              {review.title ? <h3 className="text-sm font-semibold text-brand mb-2">{review.title}</h3> : null}
              <p className="text-gray-700 leading-relaxed text-sm sm:text-base">{review.comment || 'Aucun commentaire.'}</p>

              <div className="mt-4 flex items-center justify-end gap-3">
                <a
                  href={`/product/${review.product?.id}`}
                  className="px-4 py-2 border border-brand text-brand rounded-lg hover:bg-brand-soft transition-colors text-sm font-medium"
                >
                  Voir le produit
                </a>
                <button
                  onClick={() => handleDelete(review.id)}
                  disabled={deletingId === review.id}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {deletingId === review.id ? 'Suppression...' : 'Supprimer'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
