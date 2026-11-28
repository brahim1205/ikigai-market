import fs from 'fs';
import path from 'path';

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
  const siteUrl = process.env.VITE_SITE_URL || 'https://ikigaimarketsn.com';
  const sitemapUrls: SitemapUrl[] = [...staticUrls];

  try {
    // Essayer d'initialiser le service de catégories et récupérer les données dynamiques
    try {
      // Appel direct à l'API : sous tsx, import.meta.env n'existe pas (le service du front
      // pointerait sur localhost). En CI, VITE_API_BASE_URL vise l'API de production.
      const apiBaseUrl = process.env.VITE_API_BASE_URL || 'https://api.ikigaimarketsn.com/api/v1';
      const response = await fetch(`${apiBaseUrl}/categories/public?limit=1000&is_active=true`, {
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const categoriesResponse = (await response.json()) as {
        data: Array<{ slug: string; updated_at: string }>;
      };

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
      console.warn('⚠️ Impossible de récupérer les catégories depuis l\'API (' + String(apiError) + '). Génération du sitemap avec les URLs statiques uniquement.');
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
