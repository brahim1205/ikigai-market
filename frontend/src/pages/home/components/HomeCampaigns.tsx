import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { API_CONFIG } from '../../../lib/apiConfig';

const API_BASE = API_CONFIG.BASE_URL;

const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      ...(!(options.body instanceof FormData) && { 'Content-Type': 'application/json' }),
      ...options.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`Erreur ${response.status}`);
  }

  return response.json();
};

interface Campaign {
  id: string;
  name: string;
  subject: string;
  content: string;
  type: string;
  product_id?: number;
  pack_id?: number;
  link_url?: string;
}

export default function HomeCampaigns() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadCampaigns = async () => {
    try {
      const response = await apiRequest('/campaigns/public/home');
      const data = response.data?.campaigns || [];
      setCampaigns(data);
    } catch (err) {
      console.error('Error loading campaigns:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || campaigns.length === 0) {
    return null;
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'email': return 'bg-blue-600';
      case 'sms': return 'bg-green-600';
      case 'push': return 'bg-purple-600';
      case 'social': return 'bg-orange-500';
      default: return 'bg-orange-500';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'email': return 'ri-mail-line';
      case 'sms': return 'ri-message-line';
      case 'push': return 'ri-notification-3-line';
      case 'social': return 'ri-share-line';
      default: return 'ri-megaphone-line';
    }
  };

  return (
    <section className="mb-8 sm:mb-12">
      <div className="flex items-center justify-between mb-6 sm:mb-8">
        <div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1 sm:mb-2 flex items-center gap-2">
            <i className="ri-megaphone-line text-orange-500"></i>
            Nos Promotions
          </h2>
          <p className="text-xs sm:text-sm text-gray-600">Profitez de nos offres spéciales</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {campaigns.map((campaign) => {
          // Determine the correct link
          const campaignLink = campaign.link_url || 
            (campaign.product_id ? `/product/${campaign.product_id}` : 
            (campaign.pack_id ? `/pack/${campaign.pack_id}` : '/catalog'));
          
          return (
          <a
            key={campaign.id}
            href={campaignLink}
            className="group relative overflow-hidden rounded-xl shadow-md hover:shadow-xl transition-all duration-300"
          >
            <div className={`absolute inset-0 ${getTypeColor(campaign.type)}`}>
              <div className="absolute inset-0 bg-black/20"></div>
            </div>
            <div className="relative p-6 sm:p-8 text-white">
              <div className="flex items-center gap-2 mb-3">
                <i className={`${getTypeIcon(campaign.type)} text-xl`}></i>
                <span className="text-xs uppercase tracking-wider opacity-80">
                  {campaign.type}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold mb-2 group-hover:scale-105 transition-transform">
                {campaign.subject || campaign.name}
              </h3>
              <p className="text-sm opacity-90 line-clamp-2">
                {campaign.content}
              </p>
              <div className="mt-4 flex items-center gap-2 text-sm font-medium">
                <span>Découvrir</span>
                <i className="ri-arrow-right-line group-hover:translate-x-1 transition-transform"></i>
              </div>
            </div>
          </a>
          );
        })}
      </div>
    </section>
  );
}
