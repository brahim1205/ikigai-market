import { useEffect, useState } from 'react';
import { MessageCircleMore, Quote, Star } from 'lucide-react';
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

const fallbackReviews: CustomerReview[] = [
  {
    id: 'fallback-1',
    name: 'Aminata Sarr',
    role: 'Cliente fidèle',
    comment:
      "Les produits arrivent toujours frais et bien emballés. J'aime surtout la qualité des fruits et la rapidité de livraison.",
    rating: 5,
  },
  {
    id: 'fallback-2',
    name: 'Mamadou Ndiaye',
    role: 'Client régulier',
    comment:
      "Le site est simple à utiliser et les prix restent corrects. Les épices et les fruits de mer sont vraiment de bonne qualité.",
    rating: 5,
  },
  {
    id: 'fallback-3',
    name: 'Fatou Diop',
    role: 'Nouvelle cliente',
    comment:
      "Très belle expérience d'achat. J'ai commandé pour la maison et tout était conforme, frais et livré à temps.",
    rating: 4,
  },
];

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
  return (
    <article className="bg-white rounded-2xl shadow-md p-5 sm:p-6 border border-gray-100 animate-pulse">
      <div className="flex items-center gap-1 mb-4">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="w-4 h-4 rounded-full bg-gray-200" />
        ))}
      </div>
      <div className="space-y-2 mb-5">
        <div className="h-4 bg-gray-200 rounded w-full" />
        <div className="h-4 bg-gray-200 rounded w-11/12" />
        <div className="h-4 bg-gray-200 rounded w-4/5" />
      </div>
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-full bg-gray-200" />
        <div className="space-y-2">
          <div className="h-4 bg-gray-200 rounded w-28" />
          <div className="h-3 bg-gray-200 rounded w-20" />
        </div>
      </div>
    </article>
  );
}

export default function CustomerReviews() {
  const [reviews, setReviews] = useState<CustomerReview[]>(fallbackReviews);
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
        if (active) {
          setReviews(fallbackReviews);
        }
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

  return (
    <section className="mb-8 sm:mb-12">
      <div className="flex items-center justify-between mb-6 sm:mb-8">
        <div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1 sm:mb-2 flex items-center gap-2">
            <MessageCircleMore className="w-6 h-6 text-orange-500" />
            Avis des clients
          </h2>
          <p className="text-xs sm:text-sm text-gray-600">
            Une sélection dynamique basée sur les produits les mieux notés par nos clients
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
        {loading
          ? Array.from({ length: 3 }).map((_, index) => <ReviewSkeleton key={index} />)
          : reviews.map((review) => (
              <article
                key={review.id}
                className="relative bg-white rounded-2xl shadow-md hover:shadow-xl transition-shadow duration-300 p-5 sm:p-6 border border-gray-100"
              >
                <div className="absolute top-4 right-4 text-orange-100">
                  <Quote className="w-10 h-10" />
                </div>

                <div className="flex items-center gap-1 mb-4">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star
                      key={index}
                      className={`w-4 h-4 ${
                        index < review.rating
                          ? 'text-yellow-500 fill-yellow-500'
                          : 'text-gray-200'
                      }`}
                    />
                  ))}
                </div>

                <p className="text-sm sm:text-base text-gray-600 leading-7 mb-5 pr-6">
                  "{review.comment}"
                </p>

                {review.title ? (
                  <p className="text-xs sm:text-sm font-medium text-orange-600 mb-4">
                    {review.title}
                  </p>
                ) : null}

                <div className="flex items-center gap-3">
                  {review.image ? (
                    <img
                      src={review.image}
                      alt={review.name}
                      className="w-11 h-11 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold">
                      {review.name
                        .split(' ')
                        .map((part) => part[0])
                        .join('')
                        .slice(0, 2)}
                    </div>
                  )}
                  <div>
                    <p className="text-sm sm:text-base font-semibold text-gray-800">
                      {review.name}
                    </p>
                    <p className="text-xs sm:text-sm text-gray-500">
                      {review.role}
                      {review.verified ? ' • Achat vérifié' : ''}
                    </p>
                  </div>
                </div>
              </article>
            ))}
      </div>
    </section>
  );
}
