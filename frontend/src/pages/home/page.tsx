import CommonNavbar from '../../components/CommonNavbar';
import PromotionBanner from '../../components/PromotionBanner';
import SEOHead from '../../components/SEOHead';
import Hero from './components/Hero';
import Categories from './components/Categories';
import HomeCampaigns from './components/HomeCampaigns';
import ProductSections from './components/ProductSections';
import MarketingHighlights from './components/MarketingHighlights';
import PromoCountdownSection from './components/PromoCountdownSection';
import CustomerReviews from './components/CustomerReviews';
import Newsletter from './components/Newsletter';
import NewsletterPopup from './components/NewsletterPopup';
import Footer from './components/Footer';

export default function HomePage() {
  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://ikigaimarketsn.com';

  const homeSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'IKIGAÏ Market',
    url: siteUrl,
    description:
      'Supermarché en ligne à Guédiawaye : fruits, légumes, produits de la mer et condiments du Sénégal, livrés chez vous.',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/catalog?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <>
      <SEOHead
        title="IKIGAÏ Market - Supermarché en ligne à Guédiawaye"
        description="Fruits, légumes, produits de la mer et condiments du Sénégal, livrés chez vous sous 24 à 48 h. Paiement Wave, Orange Money ou au retrait."
        keywords="épicerie en ligne, supermarché en ligne, Guédiawaye, Dakar, produits frais, livraison à domicile, IKIGAÏ Market"
        canonical={siteUrl}
        schema={homeSchema}
      />

      <CommonNavbar />
      <PromotionBanner />

      <main id="contenu" className="site-container">
        <Hero />
        <Categories />
        <HomeCampaigns />
        <ProductSections />
        <PromoCountdownSection />
        <MarketingHighlights />
        <CustomerReviews />
        <Newsletter />
      </main>

      <Footer />
      <NewsletterPopup />
    </>
  );
}
