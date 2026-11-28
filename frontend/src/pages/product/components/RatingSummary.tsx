import type { ProductReview } from '../types';
import Stars from './Stars';

export default function RatingSummary({ reviews }: { reviews: ProductReview[] }) {
  const count = reviews.length;
  const average = count ? reviews.reduce((sum, r) => sum + r.rating, 0) / count : 0;
  const distribution = [5, 4, 3, 2, 1].map((rating) => {
    const n = reviews.filter((r) => r.rating === rating).length;
    return { rating, count: n, percentage: count ? (n / count) * 100 : 0 };
  });

  return (
    <div className="mb-4 sm:mb-6 bg-amber-50 border border-amber-100 rounded-xl p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Stars value={Math.round(average)} size="text-lg" />
          <span className="font-semibold text-gray-800">{count > 0 ? average.toFixed(1) : 'N/A'}</span>
        </div>
        <span className="text-sm text-gray-600">
          {count > 0 ? `${count} avis client${count > 1 ? 's' : ''}` : 'Pas encore d’avis'}
        </span>
      </div>

      {count > 0 ? (
        <div className="mt-4 space-y-2">
          {distribution.map((item) => (
            <div key={item.rating} className="flex items-center gap-3">
              <div className="flex items-center gap-1 w-16 text-sm text-gray-700">
                <span>{item.rating}</span>
                <i className="ri-star-fill text-yellow-400 text-sm"></i>
              </div>
              <div className="flex-1 h-2.5 bg-white/80 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand rounded-full transition-all duration-500"
                  style={{ width: `${item.percentage}%` }}
                />
              </div>
              <span className="w-8 text-right text-xs text-gray-600">{item.count}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
