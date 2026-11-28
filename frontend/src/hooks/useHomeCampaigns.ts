import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../lib/apiClient';

export interface HomeCampaign {
  id: string;
  name: string;
  type: string;
  subject?: string | null;
  content?: string | null;
  link_url?: string | null;
  product_id?: number | null;
}

/** Campagnes publiées sur l'accueil (une seule requête pour la bannière et les cartes). */
export function useHomeCampaigns() {
  return useQuery({
    queryKey: ['public', 'campaigns', 'home'],
    queryFn: async () => {
      const res = await apiRequest<{ data?: { campaigns?: HomeCampaign[] } }>('/campaigns/public/home', { skipAuth: true });
      return res.data?.campaigns ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
}

/** Lien d'une campagne : URL saisie, sinon le produit lié, sinon les promotions. */
export const campaignHref = (c: HomeCampaign): string =>
  c.link_url || (c.product_id ? `/product/${c.product_id}` : '/promotions');
