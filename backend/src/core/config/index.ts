import dotenv from 'dotenv';

dotenv.config();

// =============================================================================
// SÉCURITÉ - VALIDATION DES SECRETS AU DÉMARRAGE
// =============================================================================
// Cette validation garantit que l'application refuse de démarrer
// si des secrets sensibles ne sont pas configurés correctement.

const REQUIRED_SECRETS = [
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'DATABASE_URL',
  'ENCRYPTION_KEY',
];

const REQUIRED_PRODUCTION_SECRETS = [
  'ENCRYPTION_SALT',
  'PASSWORD_RESET_CODE_SALT',
  'CSRF_SECRET',
  'PAYTECH_API_KEY',
  'PAYTECH_SECRET_KEY',
];

const OPTIONAL_SECRETS = [
  'PAYTECH_API_KEY',
  'PAYTECH_SECRET_KEY',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
];

// Patterns de mots de passe faibles à détecter
const WEAK_SECRET_PATTERNS = [
  'default',
  'secret',
  'password',
  '123456',
  'admin',
  'test',
  'development',
  'changeme',
];

interface ConfigValidationResult {
  valid: boolean;
  errors: string[];
}

function validateSecrets(): ConfigValidationResult {
  const errors: string[] = [];

  // Vérifier les secrets requis
  for (const secretName of REQUIRED_SECRETS) {
    const value = process.env[secretName];

    if (!value) {
      errors.push(`❌ FATAL: ${secretName} est requis mais non défini`);
      continue;
    }

    // Vérifier que ce n'est pas une valeur par défaut faible
    const lowerValue = value.toLowerCase();
    for (const pattern of WEAK_SECRET_PATTERNS) {
      if (lowerValue.includes(pattern) && lowerValue.length < 32) {
        errors.push(`⚠️ WARNING: ${secretName} semble être un secret faible`);
      }
    }
  }

  // Vérifier NODE_ENV
  if (process.env.NODE_ENV === 'development') {
    console.warn("⚠️ AVERTISSEMENT: NODE_ENV=development en cours d'exécution");
    console.warn('   Certains paramètres de sécurité peuvent être affaiblis');
  }

  if (process.env.NODE_ENV === 'production') {
    for (const secretName of REQUIRED_PRODUCTION_SECRETS) {
      if (!process.env[secretName]) {
        errors.push(`❌ FATAL: ${secretName} est requis en production`);
      }
    }
  }

  return {
    valid: errors.filter((e) => e.startsWith('❌')).length === 0,
    errors,
  };
}

// Valider au démarrage
const validation = validateSecrets();
if (!validation.valid) {
  console.error('\n🔒 ÉCHEC DE VALIDATION DE LA CONFIGURATION SÉCURITÉ\n');
  validation.errors.forEach((err) => console.error(err));
  console.error("\n💡 Solution: Définissez les variables d'environnement requises");
  console.error('   ou utilisez un gestionnaire de secrets (Vault, AWS Secrets Manager)\n');

  // En production, refuser le démarrage
  if (process.env.NODE_ENV === 'production') {
    process.exit(1);
  }
}

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3001',
  // URL publique de l'API (pour l'IPN PayTech). Par défaut le frontend, nginx proxifiant /api/.
  apiPublicUrl: process.env.API_PUBLIC_URL || process.env.FRONTEND_URL || 'http://localhost:3001',
  jwt: {
    accessTokenSecret: process.env.JWT_ACCESS_SECRET!,
    refreshTokenSecret: process.env.JWT_REFRESH_SECRET!,
    accessTokenExpiry: '15m', // 15 minutes
    refreshTokenExpiry: '7d', // 7 days
  },
  bcryptRounds: 12,
  databaseUrl: process.env.DATABASE_URL!,
  encryption: {
    key: process.env.ENCRYPTION_KEY!,
    salt: process.env.ENCRYPTION_SALT || 'default-salt-change-in-development',
  },
  brevo: {
    apiKey: process.env.BREVO_API_KEY || '',
    senderEmail: process.env.BREVO_SENDER_EMAIL || 'ikigaimarket01@gmail.com',
    senderName: process.env.BREVO_SENDER_NAME || 'IKIGAÏ Market',
    smsSender: process.env.BREVO_SMS_SENDER || 'IKIGAI',
  },
  paytech: {
    apiKey: process.env.PAYTECH_API_KEY || '',
    secretKey: process.env.PAYTECH_SECRET_KEY || '',
    baseUrl: process.env.PAYTECH_BASE_URL || 'https://paytech.sn/api',
  },
  rateLimiting: {
    auth: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 20, // 20 échecs max par IP (les réussites ne comptent pas)
    },
    api: {
      windowMs: 15 * 60 * 1000,
      max: 500,
    },
    payment: {
      windowMs: 60 * 60 * 1000,
      max: 10,
    },
  },
};
