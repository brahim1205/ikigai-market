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
];

const products = [
  { name: 'Pommes Rouges', description: 'Pommes rouges biologiques', price: 1500, category_id: 1, stock: 50, unit: 'kg', colors: null, sizes: null },
  { name: 'Banananes', description: 'Bananes mûres', price: 800, category_id: 1, stock: 30, unit: 'kg', colors: null, sizes: null },
  { name: 'Oranges', description: 'Oranges juteuses', price: 1200, category_id: 1, stock: 40, unit: 'kg', colors: null, sizes: null },
  { name: 'Tomates', description: 'Tomates fraîches', price: 1000, category_id: 1, stock: 35, unit: 'kg', colors: null, sizes: null },
  { name: 'Carottes', description: 'Carottes fraîches', price: 600, category_id: 1, stock: 25, unit: 'kg', colors: null, sizes: null },
  { name: 'Poulet Fermier', description: 'Poulet fermier élevé en plein air', price: 4500, category_id: 2, stock: 15, unit: 'kg', colors: null, sizes: null },
  { name: 'Poisson Thon', description: 'Thon frais du jour', price: 3500, category_id: 2, stock: 10, unit: 'kg', colors: null, sizes: null },
  { name: 'Viande Boeuf', description: 'Boeuf de qualité supérieure', price: 5000, category_id: 2, stock: 12, unit: 'kg', colors: null, sizes: null },
  { name: 'Lait Frais', description: 'Lait frais pasteurisé', price: 800, category_id: 3, stock: 50, unit: 'L', colors: null, sizes: null },
  { name: 'Yaourt Nature', description: 'Yaourt nature fait maison', price: 500, category_id: 3, stock: 40, unit: 'pot', colors: null, sizes: null },
  { name: 'Fromage Blanc', description: 'Fromage blanc crémeux', price: 1500, category_id: 3, stock: 20, unit: 'pcs', colors: null, sizes: null },
  { name: 'Riz importé', description: 'Riz longue durée', price: 3500, category_id: 4, stock: 100, unit: 'sac 25kg', colors: null, sizes: null },
  { name: 'Pâtes alimentaires', description: 'Pâtes italiennes', price: 600, category_id: 4, stock: 60, unit: 'paquet', colors: null, sizes: null },
  { name: 'Huile de palme', description: 'Huilé de palme raffinée', price: 2500, category_id: 4, stock: 45, unit: 'L', colors: null, sizes: null },
  { name: 'Eau minérale', description: 'Eau minérale naturelle', price: 300, category_id: 5, stock: 100, unit: 'pack 6', colors: null, sizes: null },
  { name: 'Jus d\'orange', description: 'Jus d\'orange naturel', price: 1500, category_id: 5, stock: 30, unit: 'L', colors: null, sizes: null },
  { name: 'Soda Cola', description: 'Boisson gazeuse', price: 500, category_id: 5, stock: 80, unit: 'pack 6', colors: null, sizes: null },
  { name: 'Pain baguette', description: 'Pain frais du jour', price: 250, category_id: 6, stock: 50, unit: 'pcs', colors: null, sizes: null },
  { name: 'Croissants', description: 'Croissants fait maison', price: 400, category_id: 6, stock: 20, unit: 'pcs', colors: null, sizes: null },
  { name: 'Gâteaux', description: 'Gâteaux متنوعة', price: 2000, category_id: 6, stock: 15, unit: 'pcs', colors: null, sizes: null },
];

const promoCodes = [
  { code: 'BIENVENUE10', discount_type: 'percentage' as const, discount_value: 10, minimum_amount: 10000, valid_from: new Date(), valid_until: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) },
  { code: 'SANSFRAIS', discount_type: 'fixed' as const, discount_value: 0, minimum_amount: 25000, valid_from: new Date(), valid_until: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) },
  { code: 'REDUCTION20', discount_type: 'percentage' as const, discount_value: 20, minimum_amount: 30000, maximum_discount: 5000, valid_from: new Date(), valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
];

async function main() {
  console.log('🌱 Début du seeding...\n');

  // Create categories
  console.log('📁 Création des catégories...');
  for (const cat of categories) {
    const existing = await prisma.category.findFirst({ where: { slug: cat.slug } });
    if (!existing) {
      await prisma.category.create({ data: cat });
      console.log(`  ✅ Catégorie: ${cat.name}`);
    } else {
      console.log(`  ⏭️ Catégorie existe: ${cat.name}`);
    }
  }

  // Create products
  console.log('\n📦 Création des produits...');
  let imgIndex = 0;
  for (const prod of products) {
    const existing = await prisma.product.findFirst({ where: { name: prod.name } });
    if (!existing) {
      const hasDiscount = Math.random() > 0.7;
      const discount = hasDiscount ? Math.floor(Math.random() * 20) + 10 : null;
      const originalPrice = hasDiscount ? Number(prod.price) : null;
      const price = hasDiscount ? Number(prod.price) * (1 - discount! / 100) : Number(prod.price);
      
      await prisma.product.create({
        data: {
          ...prod,
          price,
          original_price: originalPrice,
          discount,
          image: productImages[imgIndex % productImages.length],
          is_active: true,
        },
      });
      console.log(`  ✅ Produit: ${prod.name}`);
      imgIndex++;
    } else {
      console.log(`  ⏭️ Produit existe: ${prod.name}`);
    }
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
  console.log('\n👤 Création de l\'admin...');
  const adminPhone = '+221771234567';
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
    console.log('  ✅ Admin créé: +221771234567 / Admin123!');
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
