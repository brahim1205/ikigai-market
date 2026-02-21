import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

// Déclaration pour Node.js process
declare const process: any;

const prisma = new PrismaClient();

// Identifiants admin par défaut
const ADMIN_PHONE = '+221774543741';
const ADMIN_PASSWORD = process.env.ADMIN_SEED_PASSWORD || '';
const ADMIN_FULL_NAME = 'Administrateur';

// Données d'exemple pour les catégories
const sampleCategories = [
  {
    name: 'Fruits & Légumes',
    slug: 'fruits-legumes',
    icon: 'Carotte',
    color: 'from-green-500 to-green-600',
    description: 'Frais et bio',
  },
  {
    name: 'Viandes & Poissons',
    slug: 'viandes-poissons',
    icon: 'Poulet',
    color: 'from-red-500 to-red-600',
    description: 'Produits frais',
  },
  {
    name: 'Produits Laitiers',
    slug: 'produits-laitiers',
    icon: 'Lait',
    color: 'from-blue-500 to-blue-600',
    description: 'Lait, fromage, yaourts',
  },
  {
    name: 'Épicerie',
    slug: 'epicerie',
    icon: 'Panier',
    color: 'from-yellow-500 to-yellow-600',
    description: 'Produits secs',
  },
  {
    name: 'Boissons',
    slug: 'boissons',
    icon: 'Cafe',
    color: 'from-purple-500 to-purple-600',
    description: 'Sodas, jus, eau',
  },
  {
    name: 'Pain & Pâtisserie',
    slug: 'pain-patisserie',
    icon: 'Pain',
    color: 'from-orange-500 to-orange-600',
    description: 'Frais du jour',
  },
];

// Données d'exemple pour les produits
const sampleProducts = [
  // Fruits & Légumes
  {
    name: 'Pommes rouges',
    description: 'Pommes rouges fraîches et croquantes',
    price: 1500,
    unit: 'kg',
    stock: 50,
    category: 'Fruits & Légumes',
    image: 'https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?w=400&h=400&fit=crop',
  },
  {
    name: 'Bananes',
    description: 'Bananes mûres et sucrées',
    price: 800,
    unit: 'kg',
    stock: 100,
    category: 'Fruits & Légumes',
    image: 'https://images.unsplash.com/photo-1603833665858-e61d17a86224?w=400&h=400&fit=crop',
  },
  {
    name: 'Oranges',
    description: 'Oranges juteuses et vitaminées',
    price: 1200,
    unit: 'kg',
    stock: 75,
    category: 'Fruits & Légumes',
    image: 'https://images.unsplash.com/photo-1547514701-42782101795e?w=400&h=400&fit=crop',
  },
  {
    name: 'Tomates',
    description: 'Tomates rouges et mûres',
    price: 1000,
    unit: 'kg',
    stock: 80,
    category: 'Fruits & Légumes',
    image: 'https://images.unsplash.com/photo-1546470427-0d4db154cde8?w=400&h=400&fit=crop',
  },
  {
    name: 'Oignons',
    description: 'Oignons blancs frais',
    price: 500,
    unit: 'kg',
    stock: 200,
    category: 'Fruits & Légumes',
    image: 'https://images.unsplash.com/photo-1615475500868-1c191802455d?w=400&h=400&fit=crop',
  },
  {
    name: 'Carottes',
    description: 'Carottes oranges et croquantes',
    price: 700,
    unit: 'kg',
    stock: 60,
    category: 'Fruits & Légumes',
    image: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400&h=400&fit=crop',
  },

  // Viandes & Poissons
  {
    name: 'Poulet entier',
    description: 'Poulet fermier frais',
    price: 3500,
    unit: 'pièce',
    stock: 30,
    category: 'Viandes & Poissons',
    image: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400&h=400&fit=crop',
  },
  {
    name: 'Steak de bœuf',
    description: 'Steak de bœuf qualité supérieure',
    price: 5000,
    unit: 'kg',
    stock: 40,
    category: 'Viandes & Poissons',
    image: 'https://images.unsplash.com/photo-1600891964092-4316c288032e?w=400&h=400&fit=crop',
  },
  {
    name: 'Poisson thon',
    description: 'Thon frais du jour',
    price: 4500,
    unit: 'kg',
    stock: 25,
    category: 'Viandes & Poissons',
    image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=400&h=400&fit=crop',
  },
  {
    name: 'Œufs',
    description: 'Œufs fermiers (pack de 6)',
    price: 1200,
    unit: 'pack',
    stock: 100,
    category: 'Viandes & Poissons',
    image: 'https://images.unsplash.com/photo-1489505874974-2b04e4b14e74?w=400&h=400&fit=crop',
  },

  // Produits Laitiers
  {
    name: 'Lait frais',
    description: 'Lait entier pasteurisé (1L)',
    price: 800,
    unit: 'bouteille',
    stock: 100,
    category: 'Produits Laitiers',
    image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&h=400&fit=crop',
  },
  {
    name: 'Yaourt nature',
    description: 'Yaourt nature fermenté (pot de 125g)',
    price: 500,
    unit: 'pot',
    stock: 150,
    category: 'Produits Laitiers',
    image: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400&h=400&fit=crop',
  },
  {
    name: 'Fromage blanc',
    description: 'Fromage blanc crémeux (500g)',
    price: 1800,
    unit: 'pot',
    stock: 40,
    category: 'Produits Laitiers',
    image: 'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400&h=400&fit=crop',
  },
  {
    name: 'Beurre',
    description: 'Beurre doux (250g)',
    price: 1200,
    unit: 'barquette',
    stock: 60,
    category: 'Produits Laitiers',
    image: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=400&h=400&fit=crop',
  },

  // Épicerie
  {
    name: 'Riz local',
    description: 'Riz thaï premium (5kg)',
    price: 3500,
    unit: 'sac',
    stock: 50,
    category: 'Épicerie',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop',
  },
  {
    name: 'Farine de blé',
    description: 'Farine tout usage (2kg)',
    price: 1500,
    unit: 'sac',
    stock: 80,
    category: 'Épicerie',
    image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&h=400&fit=crop',
  },
  {
    name: 'Sucre',
    description: 'Sucre blanc cristallisé (1kg)',
    price: 800,
    unit: 'sac',
    stock: 100,
    category: 'Épicerie',
    image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400&h=400&fit=crop',
  },
  {
    name: 'Sel',
    description: 'Sel marin fin (1kg)',
    price: 400,
    unit: 'sac',
    stock: 120,
    category: 'Épicerie',
    image: 'https://images.unsplash.com/photo-1616838656048-4c26f32d1e59?w=400&h=400&fit=crop',
  },

  // Boissons
  {
    name: 'Eau minérale',
    description: 'Eau minérale naturelle (1.5L)',
    price: 500,
    unit: 'bouteille',
    stock: 200,
    category: 'Boissons',
    image: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=400&h=400&fit=crop',
  },
  {
    name: "Jus d'orange",
    description: "Jus d'orange pressé (1L)",
    price: 1500,
    unit: 'bouteille',
    stock: 50,
    category: 'Boissons',
    image: 'https://images.unsplash.com/photo-1610970881699-44a5587cabec?w=400&h=400&fit=crop',
  },
  {
    name: 'Soda cola',
    description: 'Boisson gazeuse cola (33cl)',
    price: 600,
    unit: 'canette',
    stock: 100,
    category: 'Boissons',
    image: 'https://images.unsplash.com/photo-1581636625402-29b2a704ef13?w=400&h=400&fit=crop',
  },

  // Pain & Pâtisserie
  {
    name: 'Baguette',
    description: 'Baguette traditionnelle fraîche',
    price: 500,
    unit: 'pièce',
    stock: 50,
    category: 'Pain & Pâtisserie',
    image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=400&fit=crop',
  },
  {
    name: 'Pain de mie',
    description: 'Pain de mie complet (500g)',
    price: 800,
    unit: 'pain',
    stock: 40,
    category: 'Pain & Pâtisserie',
    image: 'https://images.unsplash.com/photo-1529561847290-b5c4042e0b37?w=400&h=400&fit=crop',
  },
  {
    name: 'Croissant',
    description: 'Croissant au beurre',
    price: 700,
    unit: 'pièce',
    stock: 30,
    category: 'Pain & Pâtisserie',
    image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400&h=400&fit=crop',
  },
];

// Données d'exemple pour les codes promo
const samplePromoCodes = [
  {
    code: 'WELCOME10',
    discount_type: 'percentage' as const,
    discount_value: 10,
    minimum_amount: 5000,
    maximum_discount: 3000,
    usage_limit: 500,
    valid_from: new Date('2026-01-01T00:00:00.000Z'),
    valid_until: new Date('2026-12-31T23:59:59.000Z'),
    is_active: true,
  },
  {
    code: 'RAMADAN2026',
    discount_type: 'percentage' as const,
    discount_value: 15,
    minimum_amount: 10000,
    maximum_discount: 5000,
    usage_limit: 300,
    valid_from: new Date('2026-02-15T00:00:00.000Z'),
    valid_until: new Date('2026-04-30T23:59:59.000Z'),
    is_active: true,
  },
  {
    code: 'LIVRAISON500',
    discount_type: 'fixed' as const,
    discount_value: 500,
    minimum_amount: 3000,
    maximum_discount: null,
    usage_limit: 1000,
    valid_from: new Date('2026-01-01T00:00:00.000Z'),
    valid_until: new Date('2026-12-31T23:59:59.000Z'),
    is_active: true,
  },
  {
    code: 'WEEKEND20',
    discount_type: 'percentage' as const,
    discount_value: 20,
    minimum_amount: 15000,
    maximum_discount: 7000,
    usage_limit: 200,
    valid_from: new Date('2026-01-01T00:00:00.000Z'),
    valid_until: new Date('2026-12-31T23:59:59.000Z'),
    is_active: true,
  },
];

// Données d'exemple pour les campagnes marketing
const sampleCampaigns = [
  {
    name: 'Promo Bienvenue 2026',
    type: 'email' as const,
    status: 'sent' as const,
    subject: 'Bienvenue chez IKIGAI Market',
    content:
      'Profitez de votre code WELCOME10 pour obtenir -10% sur votre première commande.',
    target_audience: JSON.stringify({ segment: 'new' }),
    scheduled_at: null,
    sent_at: new Date('2026-01-10T10:00:00.000Z'),
    sent_count: 200,
    opened_count: 145,
    clicked_count: 62,
  },
  {
    name: 'Campagne Ramadan 2026',
    type: 'sms' as const,
    status: 'scheduled' as const,
    subject: 'Offre Ramadan',
    content: 'Ramadan2026: -15% dès 10 000 FCFA. Offre limitée.',
    target_audience: JSON.stringify({ segment: 'all' }),
    scheduled_at: new Date('2026-02-01T08:00:00.000Z'),
    sent_at: null,
    sent_count: 0,
    opened_count: 0,
    clicked_count: 0,
  },
  {
    name: 'Relance Clients Inactifs',
    type: 'push' as const,
    status: 'sent' as const,
    subject: null,
    content: 'Revenez découvrir nos nouveautés et offres exclusives cette semaine.',
    target_audience: JSON.stringify({ segment: 'inactive' }),
    scheduled_at: null,
    sent_at: new Date('2026-02-10T15:30:00.000Z'),
    sent_count: 120,
    opened_count: 54,
    clicked_count: 18,
  },
  {
    name: 'Annonce Réseaux Sociaux Avril',
    type: 'social' as const,
    status: 'draft' as const,
    subject: null,
    content: 'Nouvelle sélection de produits frais. Commandez sur ikigaimarketsn.com',
    target_audience: JSON.stringify({ segment: 'all' }),
    scheduled_at: null,
    sent_at: null,
    sent_count: 0,
    opened_count: 0,
    clicked_count: 0,
  },
];

async function main() {
  console.log('🌱 Database seeding started...');

  if (!ADMIN_PASSWORD) {
    throw new Error(
      'ADMIN_SEED_PASSWORD manquant. Définissez cette variable pour créer l\'admin en seed.'
    );
  }

  // 1. Créer l'admin
  const existingAdmin = await prisma.user.findUnique({
    where: { phone: ADMIN_PHONE },
  });

  if (existingAdmin) {
    console.log('⚠️  Admin avec ce numéro existe déjà: ' + ADMIN_PHONE);
    if (existingAdmin.role !== 'admin') {
      await prisma.user.update({
        where: { id: existingAdmin.id },
        data: { role: 'admin' },
      });
      console.log('✅ Rôle mis à jour: admin');
    }
  } else {
    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await prisma.user.create({
      data: {
        id: crypto.randomUUID(),
        phone: ADMIN_PHONE,
        full_name: ADMIN_FULL_NAME,
        password: hashedPassword,
        role: 'admin',
      },
    });
    console.log('✅ Admin créé: ' + ADMIN_PHONE);
  }

  // 2. Créer les catégories
  console.log('\n📁 Création des catégories...');
  for (const cat of sampleCategories) {
    const existingCategory = await prisma.category.findFirst({
      where: { name: cat.name },
    });

    if (!existingCategory) {
      await prisma.category.create({ data: cat });
      console.log(`✅ Catégorie créée: ${cat.name}`);
    } else {
      console.log(`⏭️  Catégorie existe déjà: ${cat.name}`);
    }
  }

  // 3. Créer les produits
  console.log('\n📦 Création des produits...');
  for (const product of sampleProducts) {
    const category = await prisma.category.findFirst({
      where: { name: product.category },
    });

    if (!category) {
      console.log(`❌ Catégorie non trouvée: ${product.category}`);
      continue;
    }

    const existingProduct = await prisma.product.findFirst({
      where: { name: product.name },
    });

    if (!existingProduct) {
      await prisma.product.create({
        data: {
          name: product.name,
          description: product.description,
          price: product.price,
          unit: product.unit,
          stock: product.stock,
          category_id: category.id,
          image: product.image,
          is_active: true,
        },
      });
      console.log(`✅ Produit créé: ${product.name}`);
    } else {
      console.log(`⏭️  Produit existe déjà: ${product.name}`);
    }
  }

  const productCount = await prisma.product.count({ where: { deleted_at: null } });

  // 4. Créer les codes promo
  console.log('\n🎟️ Création des codes promo...');
  for (const promo of samplePromoCodes) {
    const existingPromoCode = await prisma.promoCode.findUnique({
      where: { code: promo.code },
    });

    if (!existingPromoCode) {
      await prisma.promoCode.create({ data: promo });
      console.log(`✅ Code promo créé: ${promo.code}`);
    } else {
      console.log(`⏭️  Code promo existe déjà: ${promo.code}`);
    }
  }

  // 5. Créer les campagnes marketing
  console.log('\n📣 Création des campagnes marketing...');
  for (const campaign of sampleCampaigns) {
    const existingCampaign = await prisma.campaign.findFirst({ where: { name: campaign.name } });

    if (existingCampaign) {
      await prisma.campaign.update({
        where: { id: existingCampaign.id },
        data: campaign,
      });
      console.log(`♻️  Campagne mise à jour: ${campaign.name}`);
      continue;
    }

    await prisma.campaign.create({ data: campaign });
    console.log(`✅ Campagne créée: ${campaign.name}`);
  }

  const promoCount = await prisma.promoCode.count();
  const campaignCount = await prisma.campaign.count();
  console.log(`\n🎉 Seeding terminé! Total des produits: ${productCount}`);
  console.log(`🎟️ Codes promo: ${promoCount}`);
  console.log(`📣 Campagnes marketing: ${campaignCount}`);
}

main()
  .catch((e) => {
    console.error('❌ Erreur lors du seeding:', e);
    throw e;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
