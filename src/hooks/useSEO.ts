import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface SEOData {
  title: string;
  description: string;
  keywords?: string;
  canonical?: string;
  ogType?: 'website' | 'article' | 'product';
  ogImage?: string;
  schema?: Record<string, any>;
  noindex?: boolean;
}

interface ProductSEOData extends SEOData {
  product: {
    id: number;
    name: string;
    description: string;
    price: number;
    originalPrice?: number;
    discount?: number;
    image: string;
    category: string;
    rating?: number;
    reviews?: number;
    stock?: number;
  };
}

interface CategorySEOData extends SEOData {
  category: {
    id: number;
    name: string;
    description?: string;
    slug: string;
    productCount?: number;
  };
}

export function useSEO(seoData: SEOData) {
  const location = useLocation();
  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://ikigai-market.vercel.app';
  const fullUrl = seoData.canonical || `${siteUrl}${location.pathname}`;

  useEffect(() => {
    // Update document title
    document.title = seoData.title;

    // Update meta tags
    const updateMetaTag = (name: string, content: string, isProperty = false) => {
      const attribute = isProperty ? 'property' : 'name';
      let element = document.querySelector(`meta[${attribute}="${name}"]`) as HTMLMetaElement;

      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, name);
        document.head.appendChild(element);
      }

      element.setAttribute('content', content);
    };

    // Remove existing meta tags if noindex
    if (seoData.noindex) {
      updateMetaTag('robots', 'noindex, nofollow');
    } else {
      // Basic meta tags
      updateMetaTag('description', seoData.description);
      if (seoData.keywords) {
        updateMetaTag('keywords', seoData.keywords);
      }
      updateMetaTag('robots', 'index, follow');
    }

    // Canonical URL
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = fullUrl;

    // Open Graph tags
    updateMetaTag('og:type', seoData.ogType || 'website', true);
    updateMetaTag('og:url', fullUrl, true);
    updateMetaTag('og:title', seoData.title, true);
    updateMetaTag('og:description', seoData.description, true);
    updateMetaTag('og:image', seoData.ogImage || `${siteUrl}/og-default.jpg`, true);
    updateMetaTag('og:site_name', 'IKIGAÏ Market', true);
    updateMetaTag('og:locale', 'fr_FR', true);

    // Twitter tags
    updateMetaTag('twitter:card', 'summary_large_image', true);
    updateMetaTag('twitter:site', '@ikigaimarket', true);
    updateMetaTag('twitter:title', seoData.title, true);
    updateMetaTag('twitter:description', seoData.description, true);
    updateMetaTag('twitter:image', seoData.ogImage || `${siteUrl}/og-default.jpg`, true);

    // Schema.org JSON-LD
    if (seoData.schema) {
      let scriptTag = document.querySelector('script[type="application/ld+json"]');

      if (!scriptTag) {
        scriptTag = document.createElement('script');
        scriptTag.setAttribute('type', 'application/ld+json');
        document.head.appendChild(scriptTag);
      }

      scriptTag.textContent = JSON.stringify(seoData.schema);
    }

    // Cleanup function
    return () => {
      // Remove schema script if it exists
      const schemaScript = document.querySelector('script[type="application/ld+json"]');
      if (schemaScript && seoData.schema) {
        schemaScript.remove();
      }
    };
  }, [seoData, fullUrl]);
}

export function useProductSEO(productData: ProductSEOData) {
  const { product, ...seoData } = productData;
  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://ikigai-market.vercel.app';

  // Generate product schema
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.image.startsWith('http') ? product.image : `${siteUrl}${product.image}`,
    category: product.category,
    offers: {
      '@type': 'Offer',
      price: product.price,
      priceCurrency: 'XOF',
      availability: product.stock && product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      condition: 'https://schema.org/NewCondition',
      ...(product.originalPrice && {
        priceSpecification: {
          '@type': 'PriceSpecification',
          price: product.originalPrice,
          priceCurrency: 'XOF',
        }
      })
    },
    ...(product.rating && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: product.rating,
        reviewCount: product.reviews || 0,
      }
    }),
    brand: {
      '@type': 'Brand',
      name: 'IKIGAÏ Market'
    }
  };

  const enhancedSEOData: SEOData = {
    ...seoData,
    title: `${product.name} - IKIGAÏ Market`,
    description: product.description.length > 160
      ? product.description.substring(0, 157) + '...'
      : product.description,
    keywords: `${product.name}, ${product.category}, produits frais, bio, IKIGAÏ Market`,
    ogType: 'product',
    ogImage: product.image.startsWith('http') ? product.image : `${siteUrl}${product.image}`,
    schema: productSchema,
  };

  useSEO(enhancedSEOData);
}

export function useCategorySEO(categoryData: CategorySEOData) {
  const { category, ...seoData } = categoryData;

  // Generate category/collection schema
  const categorySchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: category.name,
    description: category.description || `Découvrez notre sélection de ${category.name.toLowerCase()} frais et bio`,
    url: `${import.meta.env.VITE_SITE_URL || 'https://ikigai-market.vercel.app'}/catalog?category=${category.slug}`,
    mainEntity: {
      '@type': 'ItemList',
      name: category.name,
      ...(category.productCount && {
        numberOfItems: category.productCount
      })
    }
  };

  const enhancedSEOData: SEOData = {
    ...seoData,
    title: `${category.name} - Produits frais | IKIGAÏ Market`,
    description: category.description || `Découvrez notre sélection de ${category.name.toLowerCase()} frais, bio et locaux. Livraison rapide.`,
    keywords: `${category.name}, produits frais, bio, livraison, IKIGAÏ Market`,
    schema: categorySchema,
  };

  useSEO(enhancedSEOData);
}

export function usePageSEO(pageType: 'home' | 'cart' | 'checkout' | 'account' | 'admin') {
  const pageConfigs = {
    home: {
      title: 'IKIGAÏ Market - Épicerie en ligne de produits frais et bio',
      description: 'IKIGAÏ Market propose une large sélection de produits frais, bio et locaux livrés chez vous. Fruits, légumes, viandes, fromages et plus encore. Commandez en ligne facilement.',
      keywords: 'épicerie en ligne, produits frais, bio, fruits et légumes, livraison à domicile, marché en ligne, IKIGAÏ Market',
    },
    cart: {
      title: 'Panier - IKIGAÏ Market',
      description: 'Consultez et modifiez le contenu de votre panier. Procédez au paiement en toute sécurité.',
      keywords: 'panier, commande, paiement, IKIGAÏ Market',
    },
    checkout: {
      title: 'Paiement - IKIGAÏ Market',
      description: 'Finalisez votre commande en toute sécurité. Paiement Orange Money, Wave et livraison à domicile.',
      keywords: 'paiement, commande, livraison, Orange Money, Wave, IKIGAÏ Market',
    },
    account: {
      title: 'Mon compte - IKIGAÏ Market',
      description: 'Gérez votre compte, consultez vos commandes et informations personnelles.',
      keywords: 'compte, profil, commandes, IKIGAÏ Market',
    },
    admin: {
      title: 'Administration - IKIGAÏ Market',
      description: 'Panel d\'administration IKIGAÏ Market',
      noindex: true, // Ne pas indexer les pages admin
    }
  };

  const config = pageConfigs[pageType];
  useSEO(config);
}