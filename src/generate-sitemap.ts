import fs from 'fs';
import path from 'path';
import { getCategoryService } from './services/categoryService';
import { initializeCategoryService } from './services/categoryService';

interface SitemapUrl {
  loc: string;
  lastmod?: string;
  changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
}

// URLs statiques principales
const staticUrls: SitemapUrl[] = [
  {
    loc: '/',
    changefreq: 'daily',
    priority: 1.0,
  },
  {
    loc: '/login',
    changefreq: 'monthly',
    priority: 0.8,
  },
  {
    loc: '/register',
    changefreq: 'monthly',
    priority: 0.8,
  },
  {
    loc: '/catalog',
    changefreq: 'weekly',
    priority: 0.9,
  },
  {
    loc: '/promotions',
    changefreq: 'daily',
    priority: 0.8,
  },
  {
    loc: '/contact',
    changefreq: 'monthly',
    priority: 0.6,
  },
  {
    loc: '/cart',
    changefreq: 'monthly',
    priority: 0.7,
  },
  {
    loc: '/wishlist',
    changefreq: 'weekly',
    priority: 0.7,
  },
  {
    loc: '/account',
    changefreq: 'monthly',
    priority: 0.6,
  },
];

async function generateSitemap() {
  const siteUrl = process.env.VITE_SITE_URL || 'https://ikigai-market.vercel.app';
  const sitemapUrls: SitemapUrl[] = [...staticUrls];

  try {
    // Essayer d'initialiser le service de catégories et récupérer les données dynamiques
    try {
      // Initialiser le service de catégories
      initializeCategoryService(
        () => null, // getAccessToken - pas besoin pour les données publiques
        () => null, // getRefreshToken
        () => Promise.resolve({ error: null }) // refreshAccessToken
      );

      // Récupérer toutes les catégories
      const categoriesResponse = await getCategoryService().getPublicCategories({
        limit: 1000, // Récupérer toutes les catégories
        is_active: true,
      });

      // Ajouter les URLs des catégories
      categoriesResponse.data.forEach(category => {
        sitemapUrls.push({
          loc: `/catalog?category=${category.slug}`,
          lastmod: category.updated_at.split('T')[0], // Format YYYY-MM-DD
          changefreq: 'weekly',
          priority: 0.8,
        });
      });
    } catch (apiError) {
      console.warn('⚠️ Impossible de récupérer les catégories depuis l\'API. Génération du sitemap avec les URLs statiques uniquement.');
      console.warn('Pour inclure les catégories dynamiques, assurez-vous que le backend est démarré.');
    }

    // Générer le contenu XML du sitemap
    const sitemapContent = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">

${sitemapUrls.map(url => `  <url>
    <loc>${siteUrl}${url.loc}</loc>${url.lastmod ? `
    <lastmod>${url.lastmod}</lastmod>` : ''}${url.changefreq ? `
    <changefreq>${url.changefreq}</changefreq>` : ''}${url.priority ? `
    <priority>${url.priority}</priority>` : ''}
  </url>`).join('\n')}

</urlset>`;

    // Créer le dossier public s'il n'existe pas
    const publicDir = path.join(process.cwd(), 'public');
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }

    // Écrire le fichier sitemap.xml
    const sitemapPath = path.join(publicDir, 'sitemap.xml');
    fs.writeFileSync(sitemapPath, sitemapContent, 'utf8');

    console.log(`✅ Sitemap généré avec succès: ${sitemapUrls.length} URLs`);
    console.log(`📁 Fichier créé: ${sitemapPath}`);

    // Générer aussi un sitemap index si nécessaire (pour les gros sites)
    if (sitemapUrls.length > 50000) {
      console.warn('⚠️ Plus de 50 000 URLs détectées. Considérez créer un sitemap index.');
    }

  } catch (error) {
    console.error('❌ Erreur lors de la génération du sitemap:', error);
    // Ne pas quitter le processus en cas d'erreur pour permettre le build
    console.warn('⚠️ Génération du sitemap avec les URLs statiques uniquement.');
  }
}

// Exécuter la génération si appelé directement
if (import.meta.url === `file://${process.argv[1]}`) {
  generateSitemap();
}

export { generateSitemap };