import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const categories = [
  { name: 'Fruits & Légumes', slug: 'fruits-legumes', icon: 'ri-carrot-line', color: 'from-green-500 to-green-600', description: 'Fruits et légumes frais', display_order: 1 },
  { name: 'Viandes & Poissons', slug: 'viandes-poissons', icon: 'ri-shopping-basket-line', color: 'from-red-500 to-red-600', description: 'Viandes et poissons frais', display_order: 2 },
  { name: 'Produits Laitiers', slug: 'produits-laitiers', icon: 'ri-drop-line', color: 'from-blue-500 to-blue-600', description: 'Lait, fromage, yaourts', display_order: 3 },
  { name: 'Épicerie', slug: 'epicerie', icon: 'ri-store-line', color: 'from-orange-500 to-orange-600', description: 'Produits secs et conserves', display_order: 4 },
  { name: 'Boissons', slug: 'boissons', icon: 'ri-cup-line', color: 'from-purple-500 to-purple-600', description: 'Boissons gazeuses, jus, eau', display_order: 5 },
  { name: 'Pain & Pâtisserie', slug: 'pain-patisserie', icon: 'ri-bread-line', color: 'from-amber-500 to-amber-600', description: 'Pain, viennoiseries, gâteaux', display_order: 6 },
  { name: 'Snacks', slug: 'snacks', icon: 'ri-cookie-line', color: 'from-pink-500 to-pink-600', description: 'Biscuits, chips, chocolat', display_order: 7 },
  { name: 'Hygiène & Beauté', slug: 'hygiene-beaute', icon: 'ri-heart-pulse-line', color: 'from-rose-500 to-rose-600', description: 'Produits d\'hygiène et cosmétiques', display_order: 8 },
  { name: 'Vêtements', slug: 'vetements', icon: 'ri-t-shirt-line', color: 'from-indigo-500 to-indigo-600', description: 'Vêtements et accessoires', display_order: 9 },
];

const productImages = [
  'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1606787366850-de6330128bfc?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1588196749597-9ff075ee6b5b?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1590779033100-9f60a05a013d?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1551537482-f2075a1d41f2?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1570197788417-0e82375c9371?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1576618148400-f54bed99fcfb?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1608270586620-248524c67de9?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1606923829579-0cb981a83e2e?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1562157873-818bc0726f68?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop',
];

interface ProductInput {
  name: string;
  description: string;
  price: number;
  categorySlug: string;
  stock: number;
  unit: string;
  colors: string | null;
  sizes: string | null;
}

const products: ProductInput[] = [
  // Fruits & Légumes
  { name: 'Pommes Rouges', description: 'Pommes rouges biologiques', price: 1500, categorySlug: 'fruits-legumes', stock: 50, unit: 'kg', colors: null, sizes: null },
  { name: 'Banananes', description: 'Bananes mûres', price: 800, categorySlug: 'fruits-legumes', stock: 30, unit: 'kg', colors: null, sizes: null },
  { name: 'Oranges', description: 'Oranges juteuses', price: 1200, categorySlug: 'fruits-legumes', stock: 40, unit: 'kg', colors: null, sizes: null },
  { name: 'Tomates', description: 'Tomates fraîches', price: 1000, categorySlug: 'fruits-legumes', stock: 35, unit: 'kg', colors: null, sizes: null },
  { name: 'Carottes', description: 'Carottes fraîches', price: 600, categorySlug: 'fruits-legumes', stock: 25, unit: 'kg', colors: null, sizes: null },
  { name: 'Oignons', description: 'Oignons jaunes', price: 500, categorySlug: 'fruits-legumes', stock: 40, unit: 'kg', colors: null, sizes: null },
  { name: 'Pommes de terre', description: 'Pommes de terre locales', price: 450, categorySlug: 'fruits-legumes', stock: 60, unit: 'kg', colors: null, sizes: null },
  { name: 'Avocats', description: 'Avocados mûrs', price: 800, categorySlug: 'fruits-legumes', stock: 20, unit: 'pcs', colors: null, sizes: null },
  { name: 'Mangues', description: 'Mangues douces', price: 1000, categorySlug: 'fruits-legumes', stock: 25, unit: 'kg', colors: null, sizes: null },
  { name: 'Papayes', description: 'Papayes fraîches', price: 700, categorySlug: 'fruits-legumes', stock: 15, unit: 'pcs', colors: null, sizes: null },
  { name: 'Citrons', description: 'Citrons frais', price: 600, categorySlug: 'fruits-legumes', stock: 30, unit: 'kg', colors: null, sizes: null },
  { name: 'Choux', description: 'Choux frais', price: 550, categorySlug: 'fruits-legumes', stock: 25, unit: 'pcs', colors: null, sizes: null },
  
  // Viandes & Poissons
  { name: 'Poulet Fermier', description: 'Poulet fermier élevé en plein air', price: 4500, categorySlug: 'viandes-poissons', stock: 15, unit: 'kg', colors: null, sizes: null },
  { name: 'Poisson Thon', description: 'Thon frais du jour', price: 3500, categorySlug: 'viandes-poissons', stock: 10, unit: 'kg', colors: null, sizes: null },
  { name: 'Viande Boeuf', description: 'Boeuf de qualité supérieure', price: 5000, categorySlug: 'viandes-poissons', stock: 12, unit: 'kg', colors: null, sizes: null },
  { name: 'Poisson Sole', description: 'Sole fraîche', price: 4000, categorySlug: 'viandes-poissons', stock: 8, unit: 'kg', colors: null, sizes: null },
  { name: 'Dinde', description: 'Dinde élevée en plein air', price: 5500, categorySlug: 'viandes-poissons', stock: 10, unit: 'kg', colors: null, sizes: null },
  { name: 'Porc', description: 'Porc de qualité', price: 3500, categorySlug: 'viandes-poissons', stock: 15, unit: 'kg', colors: null, sizes: null },
  { name: 'Crevettes', description: 'Crevettes fraiches', price: 6000, categorySlug: 'viandes-poissons', stock: 8, unit: 'kg', colors: null, sizes: null },
  { name: 'Cabillaud', description: 'Cabillaud frais', price: 4200, categorySlug: 'viandes-poissons', stock: 10, unit: 'kg', colors: null, sizes: null },
  
  // Produits Laitiers
  { name: 'Lait Frais', description: 'Lait frais pasteurisé', price: 800, categorySlug: 'produits-laitiers', stock: 50, unit: 'L', colors: null, sizes: null },
  { name: 'Yaourt Nature', description: 'Yaourt nature fait maison', price: 500, categorySlug: 'produits-laitiers', stock: 40, unit: 'pot', colors: null, sizes: null },
  { name: 'Fromage Blanc', description: 'Fromage blanc crémeux', price: 1500, categorySlug: 'produits-laitiers', stock: 20, unit: 'pcs', colors: null, sizes: null },
  { name: 'Beurre', description: 'Beurre frais', price: 2000, categorySlug: 'produits-laitiers', stock: 25, unit: 'pcs', colors: null, sizes: null },
  { name: 'Crème fraîche', description: 'Crème fraîche artisanale', price: 1200, categorySlug: 'produits-laitiers', stock: 20, unit: 'pcs', colors: null, sizes: null },
  { name: 'Fromage râpé', description: 'Fromage râpé pour pizza', price: 2500, categorySlug: 'produits-laitiers', stock: 30, unit: 'sachet', colors: null, sizes: null },
  { name: 'Lait caillé', description: 'Lait caillé traditionnel', price: 600, categorySlug: 'produits-laitiers', stock: 35, unit: 'pot', colors: null, sizes: null },
  { name: 'Lait en poudre', description: 'Lait en poudre - Plusieurs tailles', price: 4500, categorySlug: 'produits-laitiers', stock: 35, unit: 'boîte', colors: null, sizes: JSON.stringify(['400g', '800g', '1.5kg']) },
  
  // Épicerie
  { name: 'Riz importé', description: 'Riz longue durée', price: 3500, categorySlug: 'epicerie', stock: 100, unit: 'sac 25kg', colors: null, sizes: null },
  { name: 'Pâtes alimentaires', description: 'Pâtes italiennes', price: 600, categorySlug: 'epicerie', stock: 60, unit: 'paquet', colors: null, sizes: null },
  { name: 'Huile de palme', description: 'Huilé de palme raffinée', price: 2500, categorySlug: 'epicerie', stock: 45, unit: 'L', colors: null, sizes: null },
  { name: 'Farine de mil', description: 'Farine de mil locale', price: 800, categorySlug: 'epicerie', stock: 40, unit: 'sac', colors: null, sizes: null },
  { name: 'Sucre', description: 'Sucre en poudre', price: 700, categorySlug: 'epicerie', stock: 50, unit: 'kg', colors: null, sizes: null },
  { name: 'Sel', description: 'Sel de cuisine', price: 300, categorySlug: 'epicerie', stock: 100, unit: 'sac', colors: null, sizes: null },
  { name: 'Tomate concentré', description: 'Concentré de tomate', price: 500, categorySlug: 'epicerie', stock: 40, unit: 'boîte', colors: null, sizes: null },
  { name: 'Haricots rouges', description: 'Haricots rouges secs', price: 1200, categorySlug: 'epicerie', stock: 35, unit: 'kg', colors: null, sizes: null },
  { name: 'Lentilles', description: 'Lentilles blondes', price: 1500, categorySlug: 'epicerie', stock: 25, unit: 'kg', colors: null, sizes: null },
  { name: 'Thé en sachet', description: 'Thé noir en sachet - Plusieurs formats', price: 2000, categorySlug: 'epicerie', stock: 40, unit: 'boîte', colors: null, sizes: JSON.stringify(['25 sachets', '50 sachets', '100 sachets']) },
  { name: 'Café', description: 'Café en grains - Plusieurs poids', price: 3500, categorySlug: 'epicerie', stock: 30, unit: 'sachet', colors: null, sizes: JSON.stringify(['250g', '500g', '1kg']) },
  
  // Boissons
  { name: 'Eau minérale', description: 'Eau minérale naturelle', price: 300, categorySlug: 'boissons', stock: 100, unit: 'pack 6', colors: null, sizes: null },
  { name: 'Jus d\'orange', description: 'Jus d\'orange naturel', price: 1500, categorySlug: 'boissons', stock: 30, unit: 'L', colors: null, sizes: null },
  { name: 'Soda Cola', description: 'Boisson gazeuse', price: 500, categorySlug: 'boissons', stock: 80, unit: 'pack 6', colors: null, sizes: null },
  { name: 'Jus de mangue', description: 'Jus de mangue naturel', price: 1800, categorySlug: 'boissons', stock: 25, unit: 'L', colors: null, sizes: null },
  { name: 'Bière locale', description: 'Bière artisanale', price: 800, categorySlug: 'boissons', stock: 40, unit: 'pack 6', colors: null, sizes: null },
  { name: 'Jus de fruits mix', description: 'Mélange de jus de fruits', price: 2000, categorySlug: 'boissons', stock: 20, unit: 'L', colors: null, sizes: null },
  
  // Pain & Pâtisserie
  { name: 'Pain baguette', description: 'Pain frais du jour', price: 250, categorySlug: 'pain-patisserie', stock: 50, unit: 'pcs', colors: null, sizes: null },
  { name: 'Croissants', description: 'Croissants fait maison', price: 400, categorySlug: 'pain-patisserie', stock: 20, unit: 'pcs', colors: null, sizes: null },
  { name: 'Gâteaux', description: 'Gâteaux متنوعة', price: 2000, categorySlug: 'pain-patisserie', stock: 15, unit: 'pcs', colors: null, sizes: null },
  { name: 'Pain de mie', description: 'Pain de mie frais', price: 600, categorySlug: 'pain-patisserie', stock: 25, unit: 'pcs', colors: null, sizes: null },
  { name: 'Beignets', description: 'Beignets traditionnels', price: 300, categorySlug: 'pain-patisserie', stock: 30, unit: 'pcs', colors: null, sizes: null },
  { name: 'Brioches', description: 'Brioches artisanale', price: 450, categorySlug: 'pain-patisserie', stock: 15, unit: 'pcs', colors: null, sizes: null },
  
  // Snacks
  { name: 'Chips', description: 'Chips salées', price: 500, categorySlug: 'snacks', stock: 40, unit: 'sachet', colors: null, sizes: null },
  { name: 'Biscuits', description: 'Biscuits au chocolat', price: 400, categorySlug: 'snacks', stock: 50, unit: 'boîte', colors: null, sizes: null },
  { name: 'Chocolat', description: 'Tablette de chocolat', price: 700, categorySlug: 'snacks', stock: 30, unit: 'tablette', colors: null, sizes: null },
  { name: 'Arachides grillées', description: 'Arachides grillées salées', price: 800, categorySlug: 'snacks', stock: 35, unit: 'sachet', colors: null, sizes: null },
  { name: 'Bonbons', description: 'Bonbons variés', price: 300, categorySlug: 'snacks', stock: 60, unit: 'sachet', colors: null, sizes: null },
  { name: 'Cookies', description: 'Cookies aux pépites de chocolat', price: 600, categorySlug: 'snacks', stock: 25, unit: 'paquet', colors: null, sizes: null },
  
  // Hygiene & Beauté
  { name: 'Savon Marseille', description: 'Savon de Marseille', price: 500, categorySlug: 'hygiene-beaute', stock: 50, unit: 'pcs', colors: null, sizes: null },
  { name: 'Shampooing', description: 'Shampooing renforçant', price: 1500, categorySlug: 'hygiene-beaute', stock: 30, unit: 'bouteille', colors: null, sizes: null },
  { name: 'Crème hydratante', description: 'Crème hydratante corporelle', price: 2500, categorySlug: 'hygiene-beaute', stock: 20, unit: 'tube', colors: null, sizes: null },
  { name: 'Déodorant', description: 'Déodorant spray', price: 1200, categorySlug: 'hygiene-beaute', stock: 25, unit: 'spray', colors: null, sizes: null },
  { name: 'Pâte dentifrice', description: 'Dentifrice blanchissant', price: 800, categorySlug: 'hygiene-beaute', stock: 40, unit: 'tube', colors: null, sizes: null },
  { name: 'Gel douches', description: 'Gel douche hydratant', price: 1800, categorySlug: 'hygiene-beaute', stock: 30, unit: 'bouteille', colors: null, sizes: null },
  
  // Vêtements - AVEC VARIANTES
  { name: 'T-Shirt Coton', description: 'T-shirt en coton BIO - Plusieurs couleurs et tailles', price: 3500, categorySlug: 'vetements', stock: 100, unit: 'pcs', colors: JSON.stringify(['Blanc', 'Noir', 'Rouge', 'Bleu']), sizes: JSON.stringify(['S', 'M', 'L', 'XL']) },
  { name: 'Chemise Homme', description: 'Chemise hommes - Plusieurs couleurs et tailles', price: 8000, categorySlug: 'vetements', stock: 50, unit: 'pcs', colors: JSON.stringify(['Blanc', 'Bleu', 'Gris']), sizes: JSON.stringify(['M', 'L', 'XL', 'XXL']) },
  { name: 'Robe Femme', description: 'Robe élégante - Plusieurs couleurs', price: 12000, categorySlug: 'vetements', stock: 30, unit: 'pcs', colors: JSON.stringify(['Noir', 'Rouge', 'Bleu', 'Vert']), sizes: JSON.stringify(['S', 'M', 'L']) },
  { name: 'Pantalon Jeans', description: 'Jean classique - Plusieurs tailles', price: 6500, categorySlug: 'vetements', stock: 40, unit: 'pcs', colors: JSON.stringify(['Bleu', 'Noir']), sizes: JSON.stringify(['30', '32', '34', '36', '38']) },
  { name: 'Sandales', description: 'Sandales confortables - Plusieurs couleurs et tailles', price: 5000, categorySlug: 'vetements', stock: 40, unit: 'pcs', colors: JSON.stringify(['Marron', 'Noir', 'Beige']), sizes: JSON.stringify(['38', '39', '40', '41', '42', '43']) },
  { name: 'Chaussures Sport', description: 'Chaussures de sport - Plusieurs couleurs', price: 15000, categorySlug: 'vetements', stock: 30, unit: 'pcs', colors: JSON.stringify(['Noir', 'Blanc', 'Rouge']), sizes: JSON.stringify(['40', '41', '42', '43', '44']) },
  { name: 'Sac à dos', description: 'Sac à dos scolaire - Plusieurs couleurs', price: 4500, categorySlug: 'vetements', stock: 35, unit: 'pcs', colors: JSON.stringify(['Noir', 'Bleu', 'Vert', 'Rouge']), sizes: null },
  { name: 'Sac Femme', description: 'Sac à main femme - Plusieurs couleurs', price: 8000, categorySlug: 'vetements', stock: 20, unit: 'pcs', colors: JSON.stringify(['Noir', 'Marron', 'Beige', 'Rose']), sizes: null },
  { name: 'Pagne Wax', description: 'Pagne wax africain - Plusieurs couleurs', price: 6000, categorySlug: 'vetements', stock: 50, unit: 'pcs', colors: JSON.stringify(['Rouge', 'Bleu', 'Vert', 'Jaune', 'Violet']), sizes: JSON.stringify(['3m', '6m']) },
  { name: 'Foulard', description: 'Foulard en Wax - Plusieurs couleurs', price: 3500, categorySlug: 'vetements', stock: 60, unit: 'pcs', colors: JSON.stringify(['Rouge', 'Orange', 'Vert', 'Bleu']), sizes: null },
  { name: 'Casquette', description: 'Casquette baseball - Plusieurs couleurs', price: 2500, categorySlug: 'vetements', stock: 40, unit: 'pcs', colors: JSON.stringify(['Noir', 'Bleu', 'Rouge', 'Gris']), sizes: null },
  { name: 'Ceinture', description: 'Ceinture en cuir - Plusieurs tailles', price: 3000, categorySlug: 'vetements', stock: 35, unit: 'pcs', colors: JSON.stringify(['Marron', 'Noir']), sizes: JSON.stringify(['S', 'M', 'L', 'XL']) },
];

const promoCodes = [
  { code: 'BIENVENUE10', discount_type: 'percentage' as const, discount_value: 10, minimum_amount: 10000, valid_from: new Date(), valid_until: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) },
  { code: 'SANSFRAIS', discount_type: 'fixed' as const, discount_value: 0, minimum_amount: 25000, valid_from: new Date(), valid_until: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) },
  { code: 'REDUCTION20', discount_type: 'percentage' as const, discount_value: 20, minimum_amount: 30000, maximum_discount: 5000, valid_from: new Date(), valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
];

async function main() {
  console.log('🗑️ Nettoyage des données existantes...');
  
  await prisma.productImage.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  console.log('✅ Nettoyage terminé\n');

  console.log('🌱 Début du seeding...\n');

  // Create categories
  console.log('📁 Création des catégories...');
  const categoryMap: Record<string, number> = {};
  for (const cat of categories) {
    const created = await prisma.category.create({ data: cat });
    categoryMap[cat.slug] = created.id;
    console.log(`  ✅ Catégorie: ${cat.name}`);
  }

  // Create products
  console.log('\n📦 Création des produits...');
  let imgIndex = 0;
  for (const prod of products) {
    const categoryId = categoryMap[prod.categorySlug];
    if (!categoryId) {
      console.log(`  ⚠️ Catégorie non trouvée: ${prod.categorySlug}`);
      continue;
    }
    
    const hasDiscount = Math.random() > 0.7;
    const discount = hasDiscount ? Math.floor(Math.random() * 20) + 10 : null;
    const originalPrice = hasDiscount ? Number(prod.price) : null;
    const price = hasDiscount ? Number(prod.price) * (1 - discount! / 100) : Number(prod.price);
    const hasVariants = Boolean(prod.colors || prod.sizes);
    
    await prisma.product.create({
      data: {
        name: prod.name,
        description: prod.description,
        price: price,
        original_price: originalPrice,
        discount: discount,
        category_id: categoryId,
        stock: prod.stock,
        unit: prod.unit,
        image: productImages[imgIndex % productImages.length],
        is_active: true,
        colors: prod.colors,
        sizes: prod.sizes,
        has_variants: hasVariants,
      },
    });
    console.log(`  ✅ Produit: ${prod.name}${hasVariants ? ' (avec variantes)' : ''}`);
    imgIndex++;
  }

  // Create promo codes
  console.log('\n🏷️ Création des codes promo...');
  for (const promo of promoCodes) {
    const existing = await prisma.promoCode.findFirst({ where: { code: promo.code } });
    if (!existing) {
      await prisma.promoCode.create({ data: promo });
      console.log(`  ✅ Promo: ${promo.code}`);
    } else {
      console.log(`  ⏭️ Promo existe: ${promo.code}`);
    }
  }

  // Create admin user if not exists
  console.log('\n👤 Vérification de l\'admin...');
const adminPhone = '+221787152818';

  const existingAdmin = await prisma.user.findFirst({ where: { phone: adminPhone } });
  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash('Admin123!', 12);
    await prisma.user.create({
      data: {
        id: 'admin-default-001',
        phone: adminPhone,
        full_name: 'Administrateur',
        email: 'admin@ikigaimarket.sn',
        password: hashedPassword,
        role: 'admin',
      },
    });
    console.log(`  ✅ Admin créé: ${adminPhone} / Admin123! (à changer hors développement)`);
  } else {
    console.log('  ⏭️ Admin existe déjà');
  }

  console.log('\n🎉 Seeding terminé avec succès!');
}

main()
  .catch((e) => {
    console.error('❌ Erreur:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });