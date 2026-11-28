import CommonNavbar from '../../components/CommonNavbar';
import PromotionBanner from '../../components/PromotionBanner';
import PromotionCarousel from './components/PromotionCarousel';
import Categories from './components/Categories';
import DailyDeals from './components/DailyDeals';
import FeaturedProducts from './components/FeaturedProducts';
import CustomerReviews from './components/CustomerReviews';
import HomeCampaigns from './components/HomeCampaigns';
import MarketingHighlights from './components/MarketingHighlights';
import PromoCountdownSection from './components/PromoCountdownSection';
import NewsletterPopup from './components/NewsletterPopup';
import Footer from './components/Footer';
import SEOHead from '../../components/SEOHead';
import { useCartStore } from '../../store/useCartStore';

export default function HomePage() {
  const { getTotalItems } = useCartStore();

  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://ikigaimarketsn.com';

  const homeSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'IKIGAÏ Market',
    url: siteUrl,
    description: 'Épicerie en ligne de produits frais, bio et locaux. Livraison à domicile de fruits, légumes, viandes, fromages et plus encore.',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/categories?q={search_term_string}`,
      'query-input': 'required name=search_term_string'
    }
  };




  return (
    <>
      <SEOHead
        title="IKIGAÏ Market - Épicerie en ligne de produits frais et bio"
        description="IKIGAÏ Market propose une large sélection de produits frais, bio et locaux livrés chez vous. Fruits, légumes, viandes, fromages et plus encore. Commandez en ligne facilement."
        keywords="épicerie en ligne, produits frais, bio, fruits et légumes, livraison à domicile, marché en ligne, IKIGAÏ Market"
        canonical={siteUrl}
        schema={homeSchema}
      />
      
      <div className="min-h-screen bg-gray-50">
        <NewsletterPopup />
        <CommonNavbar cartItemsCount={getTotalItems()} />

        <main className="pt-32 pb-44 sm:pt-36 sm:pb-44 lg:pt-28 lg:pb-12">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6">
            <PromotionCarousel />
            <PromotionBanner />
            <Categories />
            <HomeCampaigns />
            <FeaturedProducts />
            <DailyDeals />
            <MarketingHighlights />
            <PromoCountdownSection />
            <CustomerReviews />
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}
