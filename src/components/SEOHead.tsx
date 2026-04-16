import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface SEOHeadProps {
  title: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  ogType?: string;
  ogImage?: string;
  schema?: Record<string, any>;
}

export default function SEOHead({
  title,
  description = 'Votre marche en ligne pour des produits frais et bio de qualite.',
  keywords,
  canonical,
  ogType = 'website',
  ogImage = 'https://ikigaimarketsn.com/og-image.jpg',
  schema
}: SEOHeadProps) {
  const location = useLocation();
  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://ikigaimarketsn.com';
  const fullUrl = canonical || `${siteUrl}${location.pathname}`;

  // Schémas par défaut
  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'IKIGAÏ Market',
    url: siteUrl,
    logo: `${siteUrl}/logo.png`,
    description: 'Votre marché en ligne pour des produits frais et bio de qualité. Livraison rapide et produits locaux.',
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+221-77-123-45-67',
      contactType: 'customer service',
      availableLanguage: 'French'
    },
    sameAs: [
      'https://www.facebook.com/ikigaimarket',
      'https://www.instagram.com/ikigaimarket',
      'https://www.twitter.com/ikigaimarket'
    ]
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'IKIGAÏ Market',
    url: siteUrl,
    description: 'Votre marché en ligne pour des produits frais et bio de qualité.',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string'
    },
    publisher: {
      '@type': 'Organization',
      name: 'IKIGAÏ Market'
    }
  };

  // Combiner les schémas
  const combinedSchemas: any[] = [organizationSchema, websiteSchema];
  if (schema) {
    combinedSchemas.push(schema);
  }

  useEffect(() => {
    // Update title
    document.title = title;

    // Update or create meta tags
    const updateMetaTag = (name: string, content: string, isProperty = false) => {
      const attribute = isProperty ? 'property' : 'name';
      let element = document.querySelector(`meta[${attribute}="${name}"]`);
      
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, name);
        document.head.appendChild(element);
      }
      
      element.setAttribute('content', content);
    };

    // Basic meta tags
    updateMetaTag('description', description);
    if (keywords) {
      updateMetaTag('keywords', keywords);
    }
    updateMetaTag('last-modified', new Date().toISOString().split('T')[0]);

    // Canonical link
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = fullUrl;

    // Open Graph tags
    updateMetaTag('og:type', ogType, true);
    updateMetaTag('og:url', fullUrl, true);
    updateMetaTag('og:title', title, true);
    updateMetaTag('og:description', description, true);
    updateMetaTag('og:image', ogImage, true);
    updateMetaTag('og:site_name', 'IKIGAÏ Market', true);
    updateMetaTag('og:locale', 'fr_FR', true);

    // Twitter tags
    updateMetaTag('twitter:card', 'summary_large_image', true);
    updateMetaTag('twitter:site', '@ikigaimarket', true);
    updateMetaTag('twitter:creator', '@ikigaimarket', true);
    updateMetaTag('twitter:url', fullUrl, true);
    updateMetaTag('twitter:title', title, true);
    updateMetaTag('twitter:description', description, true);
    updateMetaTag('twitter:image', ogImage, true);
    updateMetaTag('twitter:image:alt', title, true);

    // Schema.org JSON-LD
    let scriptTag = document.querySelector('script[type="application/ld+json"]');

    if (!scriptTag) {
      scriptTag = document.createElement('script');
      scriptTag.setAttribute('type', 'application/ld+json');
      document.head.appendChild(scriptTag);
    }

    scriptTag.textContent = JSON.stringify(combinedSchemas);

    // Cleanup function
    return () => {
      const schemaScript = document.querySelector('script[type="application/ld+json"]');
      if (schemaScript) {
        schemaScript.remove();
      }
    };
  }, [title, description, keywords, fullUrl, ogType, ogImage, schema, combinedSchemas]);

  return null;
}
