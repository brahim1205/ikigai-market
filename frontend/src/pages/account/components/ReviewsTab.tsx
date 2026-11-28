import { useEffect, useState } from 'react';
import { usePopup } from '@/hooks/usePopup';
import { apiRequest } from '../../../lib/apiClient';
import { MessageSquareQuote } from 'lucide-react';
import { Link } from 'react-router-dom';
import { sizedImage } from '../../../lib/product';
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

  if (loading) return <TabSpinner />;
  if (reviews.length === 0) {
    return (
      <EmptyState
        icon={MessageSquareQuote}
        title="Aucun avis publié"
        message="Donnez votre avis depuis la page d’un produit acheté."
        actionLabel="Voir le catalogue"
        actionPath="/catalog"
      />
    );
  }

  return (
    <ul className="space-y-3">
      {reviews.map((review) => (
        <li key={review.id} className="rounded-3xl bg-white p-5 ring-1 ring-gray-900/5 sm:p-6">
          <div className="flex items-start gap-4">
            {review.product?.image ? (
              <img src={sizedImage(review.product.image, 120)} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
            ) : (
              <span className="h-14 w-14 shrink-0 rounded-xl bg-gray-100" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link to={`/product/${review.product?.id}`} className="font-semibold text-gray-900 hover:underline">
                  {review.product?.name || 'Produit'}
                </Link>
                <span className="flex items-center gap-0.5" aria-label={`${review.rating} sur 5`}>
                  {Array.from({ length: 5 }).map((_, index) => (
                    <i key={index} aria-hidden="true" className={`${index < review.rating ? 'ri-star-fill text-amber-400' : 'ri-star-line text-gray-300'} text-sm`} />
                  ))}
                </span>
              </div>
              <p className="text-xs text-gray-500">
                {review.created_at ? new Date(review.created_at).toLocaleDateString('fr-FR') : 'Avis récent'}
                {review.is_verified ? ' · Achat vérifié' : ''}
              </p>
              {review.title && <p className="mt-3 font-medium text-gray-900">{review.title}</p>}
              <p className="mt-1 text-sm leading-relaxed text-gray-700">{review.comment || 'Aucun commentaire.'}</p>
              <button
                type="button"
                onClick={() => handleDelete(review.id)}
                disabled={deletingId === review.id}
                className="mt-4 text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-50"
              >
                {deletingId === review.id ? 'Suppression…' : 'Supprimer cet avis'}
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
