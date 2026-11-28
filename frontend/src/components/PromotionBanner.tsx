import { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { campaignHref, useHomeCampaigns } from '../hooks/useHomeCampaigns';

const DISMISS_KEY = 'ikigai-banner-dismissed';

/**
 * Bandeau d'annonce fin en haut de l'accueil (campagnes actives de l'admin).
 * Fermé une fois, il reste fermé pour la session.
 */
export default function PromotionBanner() {
  const { data: campaigns = [] } = useHomeCampaigns();
  const [index, setIndex] = useState(0);
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem(DISMISS_KEY) === '1');

  useEffect(() => {
    if (campaigns.length <= 1) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % campaigns.length), 6000);
    return () => clearInterval(timer);
  }, [campaigns.length]);

  const current = campaigns[index % Math.max(campaigns.length, 1)];
  if (dismissed || !current) return null;

  return (
    <div className="bg-gray-900 text-white">
      <div className="site-container relative flex h-10 items-center justify-center text-sm">
        <a href={campaignHref(current)} className="group inline-flex min-w-0 items-center gap-2 px-8 font-medium" aria-live="polite">
          <span className="truncate">{current.subject || current.name}</span>
          <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={() => {
            sessionStorage.setItem(DISMISS_KEY, '1');
            setDismissed(true);
          }}
          aria-label="Fermer l’annonce"
          className="absolute right-2 grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white sm:right-4"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
