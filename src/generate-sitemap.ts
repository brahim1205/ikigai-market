import { writeFileSync } from 'fs';
import { join } from 'path';

// Données des produits (même que dans product/page.tsx)
const productsData: Record<string, any> = {
  '1': {
    id: 1,
    name: 'Tomates Cerises Bio',
    price: 2615,
    oldPrice: 3925,
    unit: 'barquette 250g',
    category: 'Fruits & Légumes',
    categoryId: 1,
    rating: 4.5,
    reviews: 128,
    stock: 45,
    description: 'Nos tomates cerises bio sont cultivées avec soin dans nos fermes partenaires. Elles sont récoltées à maturité pour vous offrir une saveur sucrée et intense. Parfaites pour vos salades, apéritifs ou simplement à croquer !',
    images: [
      'https://readdy.ai/api/search-image?query=fresh%20cherry%20tomatoes%20red%20organic%20vegetables%20clean%20simple%20white%20background%20professional%20food%20photography%20vibrant%20colors%20healthy%20produce%20appetizing%20detailed%20close%20up&width=600&height=600&seq=proddetail1a&orientation=squarish',
    ],
    nutritionalInfo: {
      calories: '18 kcal',
      proteins: '0.9g',
      carbs: '3.9g',
      fats: '0.2g',
      fiber: '1.2g',
      vitamins: 'Vitamine C, Vitamine A, Vitamine K'
    },
    features: [
      'Cultivées en agriculture biologique',
      'Récoltées à maturité',
      'Sans pesticides',
      'Origine France',
      'Riches en antioxydants',
      'Saveur sucrée intense'
    ],
    storage: 'À conserver au frais entre 8°C et 12°C. Consommer dans les 5 jours après ouverture.',
    origin: 'France - Provence'
  },
  '2': {
    id: 2,
    name: 'Bananes Bio',
    price: 1630,
    oldPrice: 2290,
    unit: 'kg',
    category: 'Fruits & Légumes',
    categoryId: 1,
    rating: 4.7,
    reviews: 245,
    stock: 120,
    description: 'Bananes bio issues du commerce équitable. Cultivées sans pesticides dans des plantations respectueuses de l\'environnement. Leur chair onctueuse et leur goût sucré en font un fruit idéal pour toute la famille.',
    images: [
      'https://readdy.ai/api/search-image?query=fresh%20organic%20bananas%20bunch%20yellow%20fruit%20clean%20white%20background%20professional%20food%20photography%20healthy%20tropical%20produce%20detailed%20close%20up&width=600&height=600&seq=proddetail2a&orientation=squarish',
    ],
    nutritionalInfo: {
      calories: '89 kcal',
      proteins: '1.1g',
      carbs: '22.8g',
      fats: '0.3g',
      fiber: '2.6g',
      vitamins: 'Vitamine B6, Vitamine C, Potassium'
    },
    features: [
      'Agriculture biologique certifiée',
      'Commerce équitable',
      'Sans pesticides',
      'Origine Amérique du Sud',
      'Riches en potassium',
      'Énergie naturelle'
    ],
    storage: 'À conserver à température ambiante. Éviter le réfrigérateur.',
    origin: 'Équateur - Commerce Équitable'
  }
};

const relatedProducts = [
  {
    id: 3,
    name: 'Carottes Fraîches',
  },
  {
    id: 4,
    name: 'Salade Iceberg',
  },
  {
    id: 5,
    name: 'Pommes Golden',
  },
  {
    id: 6,
    name: 'Courgettes Bio',
  }
];

// Routes statiques
const staticRoutes = [
  '/',
  '/login',
  '/register',
  '/reset-password',
  '/account',
  '/cart',
  '/checkout',
  '/wishlist',
  '/promotions',
  '/contact',
  '/admin',
  '/admin/sales',
  '/admin/inbox',
  '/admin/catalog',
  '/admin/categories',
  '/admin/customers',
  '/admin/payments',
  '/admin/marketing',
  '/admin/analytics'
];

function generateSitemap() {
  const siteUrl = process.env.VITE_SITE_URL || 'https://example.com';
  const currentDate = new Date().toISOString();

  let sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n';
  sitemap += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

  // Ajouter les routes statiques
  staticRoutes.forEach(route => {
    sitemap += '  <url>\n';
    sitemap += `    <loc>${siteUrl}${route}</loc>\n`;
    sitemap += `    <lastmod>${currentDate}</lastmod>\n`;
    sitemap += '    <changefreq>weekly</changefreq>\n';
    sitemap += '    <priority>0.8</priority>\n';
    sitemap += '  </url>\n';
  });

  // Ajouter les produits
  Object.values(productsData).forEach((product: any) => {
    sitemap += '  <url>\n';
    sitemap += `    <loc>${siteUrl}/product/${product.id}</loc>\n`;
    sitemap += `    <lastmod>${currentDate}</lastmod>\n`;
    sitemap += '    <changefreq>daily</changefreq>\n';
    sitemap += '    <priority>0.9</priority>\n';
    sitemap += '  </url>\n';
  });

  // Ajouter les produits liés (si ils ont des pages)
  relatedProducts.forEach(product => {
    sitemap += '  <url>\n';
    sitemap += `    <loc>${siteUrl}/product/${product.id}</loc>\n`;
    sitemap += `    <lastmod>${currentDate}</lastmod>\n`;
    sitemap += '    <changefreq>daily</changefreq>\n';
    sitemap += '    <priority>0.9</priority>\n';
    sitemap += '  </url>\n';
  });

  sitemap += '</urlset>';

  // Écrire le fichier
  const sitemapPath = join(process.cwd(), 'public', 'sitemap.xml');
  writeFileSync(sitemapPath, sitemap, 'utf8');
  console.log('Sitemap généré avec succès dans public/sitemap.xml');
}

generateSitemap();