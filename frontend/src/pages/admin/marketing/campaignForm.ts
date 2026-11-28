import type { Campaign, HomePromoConfig } from '../../../services/marketingService';

/** Valeurs éditables d'une campagne (création comme modification). */
export interface CampaignFormValues {
  name: string;
  type: Campaign['type'];
  status?: Campaign['status'];
  target_audience: Campaign['target_audience'];
  subject?: string;
  content?: string;
  link_url?: string;
  scheduled_at?: string;
  home_promo_config?: HomePromoConfig;
}

export const defaultHomePromoConfig: HomePromoConfig = {
  description: '',
  discount: '',
  oldPrice: '',
  newPrice: '',
  code: '',
  ctaLabel: 'Voir l’offre',
};

export function parseHomePromoConfig(content?: string): HomePromoConfig {
  if (!content) {
    return defaultHomePromoConfig;
  }

  try {
    const parsed = JSON.parse(content);
    if (parsed && typeof parsed === 'object') {
      return {
        ...defaultHomePromoConfig,
        ...parsed,
      };
    }
  } catch {
    return {
      ...defaultHomePromoConfig,
      description: content,
    };
  }

  return defaultHomePromoConfig;
}

export function buildCampaignPayload(campaign: CampaignFormValues) {
  const isHomePromo = campaign.target_audience === 'home_promo';

  return {
    name: campaign.name,
    type: campaign.type,
    status: campaign.status,
    target_audience: campaign.target_audience,
    subject: campaign.subject,
    content: isHomePromo
      ? JSON.stringify({
          ...defaultHomePromoConfig,
          ...campaign.home_promo_config,
        })
      : campaign.content,
    link_url: campaign.link_url,
    scheduled_at: campaign.scheduled_at || undefined,
  };
}
