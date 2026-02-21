import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { apiRequest } from '../../../lib/apiClient';

type CampaignType = 'email' | 'sms' | 'push' | 'social';

interface PublicCampaign {
  id: string;
  name: string;
  type: CampaignType;
  subject?: string | null;
  content?: string | null;
}

interface Slide {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  bgColor: string;
}

const fallbackPromotions: Slide[] = [
  {
    id: 'fallback-1',
    title: 'Livraison Gratuite',
    subtitle: 'Pour toute commande supérieure à 30.000fcfa',
    image: 'https://readdy.ai/api/search-image?query=delivery%20truck%20fast%20shipping%20service%20clean%20modern%20white%20background%20professional%20logistics%20transportation%20illustration%20vibrant%20colors%20efficient%20delivery%20concept&width=1200&height=400&seq=promo1&orientation=landscape',
    bgColor: 'from-teal-500 to-teal-600',
  },
  {
    id: 'fallback-2',
    title: 'Produits Bio',
    subtitle: 'Jusqu\'à 40% de réduction sur notre sélection bio',
    image: 'https://readdy.ai/api/search-image?query=organic%20fresh%20vegetables%20fruits%20healthy%20food%20clean%20white%20background%20professional%20food%20photography%20vibrant%20colors%20natural%20produce%20eco%20friendly%20sustainable&width=1200&height=400&seq=promo2&orientation=landscape',
    bgColor: 'from-green-500 to-green-600',
  },
  {
    id: 'fallback-3',
    title: 'Nouveautés',
    subtitle: 'Découvrez nos derniers produits',
    image: 'https://readdy.ai/api/search-image?query=new%20products%20showcase%20variety%20grocery%20items%20clean%20white%20background%20professional%20retail%20photography%20colorful%20packaging%20fresh%20arrivals%20modern%20display&width=1200&height=400&seq=promo3&orientation=landscape',
    bgColor: 'from-orange-500 to-orange-600',
  },
];

const typeStyles: Record<CampaignType, { bgColor: string; image: string }> = {
  email: {
    bgColor: 'from-blue-500 to-indigo-600',
    image:
      'https://readdy.ai/api/search-image?query=email%20marketing%20campaign%20newsletter%20modern%20clean%20business%20banner%20with%20bright%20colors&width=1200&height=400&seq=mkemail&orientation=landscape',
  },
  sms: {
    bgColor: 'from-emerald-500 to-green-600',
    image:
      'https://readdy.ai/api/search-image?query=sms%20mobile%20message%20marketing%20phone%20notification%20clean%20modern%20promo%20banner&width=1200&height=400&seq=mksms&orientation=landscape',
  },
  push: {
    bgColor: 'from-violet-500 to-purple-600',
    image:
      'https://readdy.ai/api/search-image?query=push%20notification%20marketing%20mobile%20app%20clean%20modern%20digital%20banner&width=1200&height=400&seq=mkpush&orientation=landscape',
  },
  social: {
    bgColor: 'from-orange-500 to-red-600',
    image:
      'https://readdy.ai/api/search-image?query=social%20media%20marketing%20campaign%20content%20modern%20vibrant%20banner&width=1200&height=400&seq=mksocial&orientation=landscape',
  },
};

function campaignToSlide(campaign: PublicCampaign): Slide {
  const fallbackStyle = typeStyles.email;
  const style = typeStyles[campaign.type] || fallbackStyle;
  return {
    id: campaign.id,
    title: campaign.subject?.trim() || campaign.name,
    subtitle: campaign.content?.trim() || 'Découvrez nos offres et nouveautés du moment',
    image: style.image,
    bgColor: style.bgColor,
  };
}

export default function PromotionCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [promotions, setPromotions] = useState<Slide[]>(fallbackPromotions);

  useEffect(() => {
    const loadHomeCampaigns = async () => {
      try {
        const response: any = await apiRequest('/campaigns/public/home?limit=6', { skipAuth: true });
        const campaigns = response?.data?.campaigns;

        if (Array.isArray(campaigns) && campaigns.length > 0) {
          setPromotions(campaigns.map(campaignToSlide));
        }
      } catch (error) {
        // Fallback conservé en cas d'erreur API
        console.warn('PromotionCarousel: impossible de charger les campagnes home', error);
      }
    };

    loadHomeCampaigns();
  }, []);

  useEffect(() => {
    if (promotions.length <= 1) return;

    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % promotions.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [promotions.length]);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const nextSlide = () => {
    if (promotions.length === 0) return;
    setCurrentSlide((prev) => (prev + 1) % promotions.length);
  };

  const prevSlide = () => {
    if (promotions.length === 0) return;
    setCurrentSlide((prev) => (prev - 1 + promotions.length) % promotions.length);
  };

  return (
    <section className="relative w-full h-48 sm:h-64 md:h-80 lg:h-96 rounded-xl sm:rounded-2xl overflow-hidden shadow-lg mb-4 sm:mb-6">
      {promotions.map((promo, index) => (
        <div
          key={promo.id}
          className={`absolute inset-0 transition-opacity duration-500 ${
            index === currentSlide ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className={`absolute inset-0 bg-gradient-to-r ${promo.bgColor}`}>
            <div className="absolute inset-0 bg-black/20"></div>
          </div>
          <div className="relative w-full h-full">
            <img
              src={promo.image}
              alt={promo.title}
              loading="lazy"
              className="w-full h-full object-cover object-top opacity-40"
            />
          </div>
          <div className="absolute inset-0 flex items-center justify-center text-center px-4 sm:px-6">
            <div>
              <h2 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-2 sm:mb-4 drop-shadow-lg">
                {promo.title}
              </h2>
              <p className="text-sm sm:text-lg md:text-xl lg:text-2xl text-white/95 drop-shadow-md">
                {promo.subtitle}
              </p>
            </div>
          </div>
        </div>
      ))}

      {/* Navigation Arrows */}
      <button
        onClick={prevSlide}
        className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-white/80 hover:bg-white rounded-full flex items-center justify-center transition-colors cursor-pointer z-10"
      >
        <ChevronLeft className="text-gray-800 text-lg sm:text-2xl" />
      </button>
      <button
        onClick={nextSlide}
        className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-white/80 hover:bg-white rounded-full flex items-center justify-center transition-colors cursor-pointer z-10"
      >
        <ChevronRight className="text-gray-800 text-lg sm:text-2xl" />
      </button>

      {/* Dots */}
      <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 sm:gap-2 z-10">
        {promotions.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={`w-2 h-2 sm:w-3 sm:h-3 rounded-full transition-all cursor-pointer ${
              index === currentSlide ? 'bg-white w-6 sm:w-8' : 'bg-white/50'
            }`}
          />
        ))}
      </div>
    </section>
  );
}
