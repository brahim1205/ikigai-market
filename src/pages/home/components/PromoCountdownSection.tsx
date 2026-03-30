import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../../../lib/apiClient';

interface PromoCampaign {
  id: string;
  name: string;
  title: string;
  description: string;
  discount: string;
  oldPrice: string;
  newPrice: string;
  code: string;
  ctaLabel: string;
  linkUrl: string;
  endsAt?: string | null;
  status: string;
}

function getTimeRemaining(targetDate: Date | null, now: number) {
  if (!targetDate) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const diff = Math.max(0, targetDate.getTime() - now);
  const totalSeconds = Math.floor(diff / 1000);

  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

const fallbackPromo: PromoCampaign = {
  id: 'fallback-home-promo',
  name: 'Offre spéciale de la semaine',
  title: 'Promo flash sur les fruits de mer',
  description: 'Profitez d’une remise limitée sur une sélection fraîche du jour avant la fin du chrono.',
  discount: '-25%',
  oldPrice: '12 000 CFA',
  newPrice: '9 000 CFA',
  code: 'IKIGAI25',
  ctaLabel: 'Voir l’offre',
  linkUrl: '/promotions',
  endsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000 + 8 * 60 * 60 * 1000).toISOString(),
  status: 'fallback',
};

export default function PromoCountdownSection() {
  const [now, setNow] = useState(Date.now());
  const [promo, setPromo] = useState<PromoCampaign>(fallbackPromo);

  useEffect(() => {
    const loadPromo = async () => {
      try {
        const response = await apiRequest<{ data?: { campaign?: PromoCampaign | null } }>(
          '/campaigns/public/home-promo',
          { skipAuth: true }
        );

        if (response?.data?.campaign) {
          setPromo({
            ...fallbackPromo,
            ...response.data.campaign,
          });
        }
      } catch {
        setPromo(fallbackPromo);
      }
    };

    void loadPromo();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const endsAt = useMemo(() => (promo.endsAt ? new Date(promo.endsAt) : null), [promo.endsAt]);
  const time = getTimeRemaining(endsAt, now);

  return (
    <section className="mb-8 sm:mb-12">
      <div className="relative overflow-hidden rounded-[24px] border border-orange-200 bg-gradient-to-r from-[#fff7ed] via-white to-[#fff1e8] px-4 py-5 shadow-lg sm:px-6 sm:py-5">
        <div className="absolute -top-12 right-4 h-28 w-28 rounded-full bg-orange-200/35 blur-3xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#FE7C04] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
              <i className="ri-fire-line"></i>
              Promotion limitée
            </span>
            <h2 className="mb-2 text-lg font-bold text-gray-900 sm:text-xl lg:text-2xl">
              {promo.title}
            </h2>
            <p className="mb-4 max-w-xl text-sm leading-6 text-gray-600">{promo.description}</p>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-2xl bg-white px-4 py-2 shadow-sm ring-1 ring-orange-100">
                <p className="text-[11px] uppercase tracking-[0.16em] text-gray-400">Prix promo</p>
                <div className="flex items-end gap-2">
                  <span className="text-xl font-bold text-[#FE7C04]">{promo.newPrice}</span>
                  {promo.oldPrice ? (
                    <span className="text-sm text-gray-400 line-through">{promo.oldPrice}</span>
                  ) : null}
                </div>
              </div>
              {promo.code ? (
                <div className="rounded-2xl bg-white px-4 py-2 shadow-sm ring-1 ring-orange-100">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-gray-400">Code</p>
                  <p className="text-sm font-semibold text-gray-900">{promo.code}</p>
                </div>
              ) : null}
              {promo.discount ? (
                <div className="rounded-2xl bg-[#FEF1E1] px-4 py-2 text-lg font-bold text-[#FE7C04]">
                  {promo.discount}
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-3 lg:items-end">
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: 'J', value: time.days },
                { label: 'H', value: time.hours },
                { label: 'M', value: time.minutes },
                { label: 'S', value: time.seconds },
              ].map((part) => (
                <div
                  key={part.label}
                  className="w-14 rounded-2xl bg-gray-950 py-3 text-center text-white sm:w-16"
                >
                  <p className="text-lg font-bold tabular-nums">
                    {String(part.value).padStart(2, '0')}
                  </p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-white/45">
                    {part.label}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {endsAt ? (
                <p className="text-xs text-gray-500 sm:text-sm">
                  Jusqu’au {endsAt.toLocaleDateString('fr-FR')} à{' '}
                  {endsAt.toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              ) : null}
              <a
                href={promo.linkUrl || '/promotions'}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FE7C04] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#E56D03]"
              >
                {promo.ctaLabel || 'Voir l’offre'}
                <i className="ri-arrow-right-line"></i>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
