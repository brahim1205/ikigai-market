import { useState, type FormEvent } from 'react';
import { apiRequest } from '../../../lib/apiClient';
import { reviewSchema } from '../../../lib/validations';

interface ReviewFormProps {
  productId: string;
  isLoggedIn: boolean;
  onPublished: () => void;
}

const EMPTY_REVIEW = { rating: 5, title: '', comment: '' };
const fieldClass =
  'w-full rounded-xl border-0 bg-white px-4 py-3 text-sm text-gray-900 ring-1 ring-gray-900/15 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900';

export default function ReviewForm({ productId, isLoggedIn, onPublished }: ReviewFormProps) {
  const [form, setForm] = useState(EMPTY_REVIEW);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!isLoggedIn) {
      window.location.href = `/login?redirect=/product/${productId}`;
      return;
    }

    setError(null);
    setSuccess(null);

    const validation = reviewSchema.safeParse({ rating: form.rating, comment: form.comment });
    if (!validation.success) {
      setError(validation.error.issues[0]?.message || 'Avis invalide');
      return;
    }

    try {
      setSubmitting(true);
      // Client partagé : gère cookie de session, CSRF et rafraîchissement du token
      const response = await apiRequest<{ message?: string }>(`/products/${productId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          rating: form.rating,
          title: form.title.trim() || undefined,
          comment: form.comment.trim(),
        }),
      });

      setSuccess(response.message || 'Avis publié avec succès');
      setForm(EMPTY_REVIEW);
      onPublished();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'enregistrer l'avis");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-bold sm:text-2xl mb-1">Donnez votre avis</h2>
        <p className="text-sm text-gray-500">Partagez votre expérience après votre achat.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white ring-1 ring-gray-900/5 rounded-2xl p-5 sm:p-6 space-y-5">
        <div>
          <span className="block text-sm font-medium text-gray-700 mb-2">Votre note</span>
          <div className="flex items-center gap-2" role="radiogroup" aria-label="Votre note">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={form.rating === value}
                aria-label={`${value} étoile${value > 1 ? 's' : ''}`}
                onClick={() => setForm((prev) => ({ ...prev, rating: value }))}
                className="cursor-pointer"
              >
                <i className={`${value <= form.rating ? 'ri-star-fill text-amber-400' : 'ri-star-line text-gray-300'} text-2xl`}></i>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="review-title" className="block text-sm font-medium text-gray-700 mb-2">Titre</label>
          <input
            id="review-title"
            type="text"
            value={form.title}
            onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Résumé de votre avis"
            className={fieldClass}
          />
        </div>

        <div>
          <label htmlFor="review-comment" className="block text-sm font-medium text-gray-700 mb-2">Commentaire</label>
          <textarea
            id="review-comment"
            value={form.comment}
            onChange={(e) => setForm((prev) => ({ ...prev, comment: e.target.value }))}
            placeholder="Décrivez votre expérience avec ce produit"
            rows={5}
            className={`${fieldClass} resize-none`}
          />
        </div>

        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        ) : null}

        {success ? (
          <div role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{success}</div>
        ) : null}

        {!isLoggedIn ? (
          <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-700">
            Connectez-vous pour laisser un avis sur ce produit.
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="h-12 w-full bg-gray-900 text-white rounded-full hover:bg-gray-800 transition-colors font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {submitting ? 'Publication en cours...' : 'Publier mon avis'}
        </button>
      </form>
    </div>
  );
}
