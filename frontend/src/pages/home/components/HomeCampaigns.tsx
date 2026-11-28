import { ArrowRight } from 'lucide-react';
import SectionHeader from '../../../components/ui/SectionHeader';
import { campaignHref, useHomeCampaigns } from '../../../hooks/useHomeCampaigns';

/** Cartes des campagnes en cours (saisies dans l'admin > Marketing). */
export default function HomeCampaigns() {
  const { data: campaigns = [] } = useHomeCampaigns();
  if (campaigns.length === 0) return null;

  return (
    <section aria-labelledby="campaigns-title" className="mt-12 sm:mt-16">
      <SectionHeader id="campaigns-title" title="En ce moment" />
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {campaigns.map((campaign, i) => (
          <li key={campaign.id}>
            <a
              href={campaignHref(campaign)}
              className={`group flex h-full flex-col rounded-3xl p-6 transition hover:-translate-y-0.5 hover:shadow-lift sm:p-8 ${
                i % 3 === 0 ? 'bg-brand-50' : i % 3 === 1 ? 'bg-sand' : 'bg-white ring-1 ring-gray-900/5'
              }`}
            >
              <h3 className="text-lg font-bold sm:text-xl">{campaign.subject || campaign.name}</h3>
              {campaign.content && <p className="mt-2 line-clamp-3 text-sm text-gray-700">{campaign.content}</p>}
              <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-gray-900">
                Découvrir
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
