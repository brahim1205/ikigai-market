import { writeFileSync } from 'fs';
import { join } from 'path';

// Produits dynamiques (sera vide au départ, rempli par l'admin)
const productsData: Record<string, any> = {};
const relatedProducts: any[] = [];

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
  // Pour Vite, utiliser import.meta.env au lieu de process.env
  const siteUrl = 'https://ikigaimarketsn.vercel.app';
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