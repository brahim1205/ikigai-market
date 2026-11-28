import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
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


export default function PromoCountdownSection() {
  const [now, setNow] = useState(Date.now());
  // Aucune promo inventée : la section n'apparaît que si une campagne réelle est active.
  const [promo, setPromo] = useState<PromoCampaign | null>(null);

  useEffect(() => {
    const loadPromo = async () => {
      try {
        const response = await apiRequest<{ data?: { campaign?: PromoCampaign | null } }>(
          '/campaigns/public/home-promo',
          { skipAuth: true }
        );

        if (response?.data?.campaign) {
          setPromo(response.data.campaign);
        }
      } catch {
        setPromo(null);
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

  const endsAt = useMemo(() => (promo?.endsAt ? new Date(promo.endsAt) : null), [promo?.endsAt]);
  const time = getTimeRemaining(endsAt, now);

  // Pas de campagne, ou campagne expirée : on n'affiche rien.
  if (!promo || (endsAt && endsAt.getTime() <= now)) {
    return null;
  }

  const parts = [
    { label: 'jours', value: time.days },
    { label: 'heures', value: time.hours },
    { label: 'min', value: time.minutes },
    { label: 's', value: time.seconds },
  ];

  return (
    <section aria-labelledby="promo-title" className="mt-12 sm:mt-16">
      <div className="grid gap-8 rounded-3xl bg-brand-50 p-6 sm:p-10 lg:grid-cols-[1.3fr_1fr] lg:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Offre limitée</p>
          <h2 id="promo-title" className="mt-2 text-2xl font-bold sm:text-3xl">
            {promo.title}
          </h2>
          {promo.description && <p className="mt-2 max-w-xl text-gray-700">{promo.description}</p>}
          <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-3">
            {promo.newPrice && (
              <p>
                <span className="text-3xl font-bold text-gray-900">{promo.newPrice}</span>
                {promo.oldPrice && <span className="ml-2 text-gray-400 line-through">{promo.oldPrice}</span>}
              </p>
            )}
            {promo.discount && <span className="rounded-full bg-brand px-3 py-1 text-sm font-bold text-white">{promo.discount}</span>}
            {promo.code && (
              <p className="text-sm text-gray-700">
                Code <span className="rounded-lg bg-white px-2 py-1 font-mono font-bold text-gray-900 ring-1 ring-gray-900/10">{promo.code}</span>
              </p>
            )}
          </div>
        </div>

        <div className="lg:justify-self-end">
          {endsAt && (
            <>
              <p className="text-sm text-gray-600" aria-live="off">
                Se termine le {endsAt.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} à{' '}
                {endsAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
              </p>
              <div className="mt-3 grid grid-cols-4 gap-2" aria-hidden="true">
                {parts.map((part) => (
                  <div key={part.label} className="w-16 rounded-2xl bg-white py-3 text-center ring-1 ring-gray-900/5">
                    <p className="text-xl font-bold tabular-nums text-gray-900">{String(part.value).padStart(2, '0')}</p>
                    <p className="text-[11px] text-gray-500">{part.label}</p>
                  </div>
                ))}
              </div>
            </>
          )}
          <a
            href={promo.linkUrl || '/promotions'}
            className="group mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-gray-900 px-6 text-sm font-semibold text-white hover:bg-gray-800"
          >
            {promo.ctaLabel || 'Voir l’offre'}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
