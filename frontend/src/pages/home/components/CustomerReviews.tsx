import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import SectionHeader from '../../../components/ui/SectionHeader';
import { sizedImage } from '../../../lib/product';
import { API_CONFIG } from '../../../lib/apiConfig';

interface CustomerReview {
  id: string;
  name: string;
  role: string;
  comment: string;
  rating: number;
  image?: string | null;
  title?: string | null;
  verified?: boolean;
}


interface ReviewsApiResponse {
  success: boolean;
  data?: Array<{
    id: string;
    rating: number;
    title?: string | null;
    comment?: string | null;
    is_verified?: boolean;
    customer_name?: string | null;
    product?: {
      id: number;
      name: string;
      image?: string | null;
      category?: string | null;
    };
  }>;
}

function ReviewSkeleton() {
  return <div className="h-52 animate-pulse rounded-3xl bg-gray-100" aria-hidden="true" />;
}

export default function CustomerReviews() {
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadReviews = async () => {
      try {
        const response = await fetch(`${API_CONFIG.BASE_URL}/products/public/reviews?limit=3`, {
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error(`Erreur ${response.status}`);
        }

        const payload: ReviewsApiResponse = await response.json();
        const dynamicReviews = Array.isArray(payload?.data)
          ? payload.data
              .filter((review) => review.comment?.trim())
              .map((review) => ({
                id: review.id,
                name: review.customer_name?.trim() || 'Client IKIGAÏ',
                role: review.product?.name
                  ? `Avis sur ${review.product.name}`
                  : 'Client vérifié',
                comment: review.comment!.trim(),
                rating: Math.max(1, Math.min(5, Math.round(Number(review.rating || 4)))),
                image: review.product?.image || null,
                title: review.title || null,
                verified: Boolean(review.is_verified),
              }))
          : [];

        if (active && dynamicReviews.length > 0) {
          setReviews(dynamicReviews);
        }
      } catch (error) {
        console.error('Erreur chargement avis clients:', error);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadReviews();

    return () => {
      active = false;
    };
  }, []);

  // Uniquement de vrais avis : sans avis publiés, la section est masquée.
  if (!loading && reviews.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="reviews-title" className="mt-12 sm:mt-16">
      <SectionHeader id="reviews-title" title="Ils nous font confiance" subtitle="Avis publiés par nos clients." />
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {loading
          ? Array.from({ length: 3 }).map((_, index) => (
              <li key={index}>
                <ReviewSkeleton />
              </li>
            ))
          : reviews.map((review) => (
              <li key={review.id}>
                <figure className="flex h-full flex-col rounded-3xl bg-white p-6 ring-1 ring-gray-900/5">
                  <div className="flex gap-0.5" aria-label={`${review.rating} sur 5`}>
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star
                        key={index}
                        aria-hidden="true"
                        className={`h-4 w-4 ${index < review.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`}
                      />
                    ))}
                  </div>
                  {review.title && <p className="mt-4 font-semibold text-gray-900">{review.title}</p>}
                  <blockquote className="mt-2 flex-1 text-[15px] leading-relaxed text-gray-700">« {review.comment} »</blockquote>
                  <figcaption className="mt-5 flex items-center gap-3 border-t border-gray-100 pt-4">
                    {review.image ? (
                      <img src={sizedImage(review.image, 96)} alt="" className="h-10 w-10 rounded-full object-cover" />
                    ) : (
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">
                        {review.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-gray-900">{review.name}</span>
                      <span className="block truncate text-xs text-gray-500">
                        {review.role}
                        {review.verified ? ' · Achat vérifié' : ''}
                      </span>
                    </span>
                  </figcaption>
                </figure>
              </li>
            ))}
      </ul>
    </section>
  );
}
