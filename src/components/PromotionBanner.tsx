import { useState, useEffect } from 'react';
import { X, ChevronRight, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/apiClient';

interface PublicCampaign {
  id: string;
  name: string;
  type: 'email' | 'sms' | 'push' | 'social';
  subject?: string | null;
  content?: string | null;
  link_url?: string | null;
}

export default function PromotionBanner() {
  const [campaigns, setCampaigns] = useState<PublicCampaign[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadCampaigns = async () => {
      try {
        const response: any = await apiRequest('/campaigns/public/home?limit=3', { skipAuth: true });
        const campaignsData = response?.data?.campaigns;
        
        if (Array.isArray(campaignsData) && campaignsData.length > 0) {
          setCampaigns(campaignsData);
          setIsVisible(true);
        } else {
          setIsVisible(false);
        }
      } catch (error) {
        console.warn('PromotionBanner: impossible de charger les campagnes', error);
        setIsVisible(false);
      } finally {
        setIsLoading(false);
      }
    };

    loadCampaigns();
  }, []);

  useEffect(() => {
    if (campaigns.length <= 1) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % campaigns.length);
    }, 6000);

    return () => clearInterval(timer);
  }, [campaigns.length]);

  const handleClose = () => {
    setIsVisible(false);
  };

  const currentCampaign = campaigns[currentIndex];

  // Ne pas afficher si pas de campagne ou en cours de chargement
  if (isLoading || !isVisible || campaigns.length === 0) {
    return null;
  }

  // Style selon le type de campagne
  const getBannerStyle = (type: string) => {
    switch (type) {
      case 'email':
        return 'bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600';
      case 'sms':
        return 'bg-gradient-to-r from-emerald-500 via-green-500 to-teal-600';
      case 'push':
        return 'bg-gradient-to-r from-violet-600 via-purple-500 to-fuchsia-600';
      case 'social':
        return 'bg-gradient-to-r from-orange-500 via-red-500 to-pink-600';
      default:
        return 'bg-gradient-to-r from-[#FE7C04] via-[#FF8A2C] to-[#FF9F45]';
    }
  };

  const bannerStyle = getBannerStyle(currentCampaign?.type || 'email');

  return (
    <div className={`fixed top-0 left-0 right-0 z-50 ${bannerStyle} shadow-lg`}>
      <div className="relative">
        {/* Effet de brillance animé */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer"></div>
        </div>
        
        {/* Contenu principal */}
        <div className="relative max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex items-center justify-center h-12 sm:h-14">
            {/* Bouton précédent */}
            {campaigns.length > 1 && (
              <button
                onClick={() => setCurrentIndex((prev) => (prev - 1 + campaigns.length) % campaigns.length)}
                className="absolute left-0 sm:left-2 top-1/2 -translate-y-1/2 text-white/70 hover:text-white p-2 transition-all hover:scale-110 cursor-pointer"
                aria-label="Previous promotion"
              >
                <ChevronRight className="rotate-180" size={20} />
              </button>
            )}

            {/* Texte promotionnel avec icône */}
            <div className="flex-1 text-center px-10 sm:px-16">
              <a
                href={currentCampaign?.link_url || '/promotions'}
                className="inline-flex items-center gap-2 sm:gap-3 text-white text-sm sm:text-base font-semibold hover:text-white/90 transition-all cursor-pointer group"
              >
                {/* Icône de sparkle */}
                <Sparkles size={16} className="sm:w-5 sm:h-5 text-yellow-200 animate-pulse" />
                
                <span className="hidden sm:inline">
                  {currentCampaign?.subject || currentCampaign?.name}
                </span>
                <span className="sm:hidden">
                  {currentCampaign?.content?.substring(0, 40) || currentCampaign?.name}
                  {(currentCampaign?.content?.length || 0) > 40 ? '...' : ''}
                </span>
                
                {/* Flèche avec animation */}
                <ChevronRight size={16} className="sm:w-5 sm:h-5 transition-transform group-hover:translate-x-1" />
              </a>
            </div>

            {/* Indicateurs de navigation */}
            {campaigns.length > 1 && (
              <div className="hidden md:flex items-center gap-1.5 absolute right-16">
                {campaigns.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentIndex(index)}
                    className={`w-2.5 h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                      index === currentIndex
                        ? 'bg-white scale-125 shadow-md'
                        : 'bg-white/40 hover:bg-white/60'
                    }`}
                    aria-label={`Aller à la promotion ${index + 1}`}
                  />
                ))}
              </div>
            )}

            {/* Bouton suivant */}
            {campaigns.length > 1 && (
              <button
                onClick={() => setCurrentIndex((prev) => (prev + 1) % campaigns.length)}
                className="absolute right-8 sm:right-16 text-white/70 hover:text-white p-2 transition-all hover:scale-110 cursor-pointer"
                aria-label="Next promotion"
              >
                <ChevronRight size={20} />
              </button>
            )}

            {/* Bouton fermer avec animation */}
            <button
              onClick={handleClose}
              className="absolute right-0 sm:right-2 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-2 transition-all hover:bg-white/20 rounded-full cursor-pointer"
              aria-label="Fermer le bandeau"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      </div>
      
      {/* Animation CSS personnalisée */}
      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .animate-shimmer {
          animation: shimmer 3s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
