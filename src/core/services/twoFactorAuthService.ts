// =============================================================================
// SÉCURITÉ - AUTHENTIFICATION À DEUX FACTEURS (2FA)
// =============================================================================
// Implémentation TOTP pour l'authentification à deux facteurs des administrateurs
// Utilise speakeasy pour la génération et vérification des codes TOTP

import crypto from 'crypto';

// =============================================================================
// TYPES
// =============================================================================

export interface TOTPSecret {
  base32: string; // Secret encodé en base32 pour l'utilisateur
  ascii: string; // Secret en format ASCII pour le serveur
  qrCodeUrl?: string; // URL pour le QR code (à générer côté client)
}

export interface TOTPVerifyResult {
  valid: boolean;
  delta?: number; // Différence de fenêtre temporelle
  message?: string;
}

export interface BackupCode {
  code: string;
  used: boolean;
}

// =============================================================================
// CONSTANTES
// =============================================================================

// Configuration TOTP
const TOTP_ISSUER = 'Ikigai Market';
const TOTP_DIGITS = 6;
const TOTP_PERIOD = 30; // secondes
const TOTP_ALGORITHM = 'sha1';
const TOTP_WINDOW = 1; // Tolérance de ±1 période (30 secondes de chaque côté)

// Nombre de codes de backup générés
const BACKUP_CODES_COUNT = 10;
const BACKUP_CODE_LENGTH = 8;

// =============================================================================
// FONCTIONS UTILITAIRES
// =============================================================================

/**
 * Génère un secret TOTP aléatoire
 */
export function generateTOTPSecret(): TOTPSecret {
  // Générer 20 bytes aléatoires (160 bits)
  const buffer = crypto.randomBytes(20);
  const ascii = buffer.toString('hex');

  // Encoder en base32
  const base32 = base32Encode(buffer);

  return {
    base32,
    ascii,
    // L'URL sera générée côté client avec la librairie otplib
  };
}

/**
 * Génère l'URL otpauth pour le QR code
 */
export function generateOtpauthUrl(secret: string, accountName: string): string {
  const encodedIssuer = encodeURIComponent(TOTP_ISSUER);
  const encodedAccount = encodeURIComponent(accountName);

  return `otpauth://totp/${encodedIssuer}:${encodedAccount}?secret=${secret}&issuer=${encodedIssuer}&algorithm=${TOTP_ALGORITHM}&digits=${TOTP_DIGITS}&period=${TOTP_PERIOD}`;
}

/**
 * Génère un code de backup
 */
export function generateBackupCode(): string {
  // Format: XXXX-XXXX (8 caractères alphanumériques)
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Pas de I, O, 1, 0 pour éviter les confusions
  let code = '';
  for (let i = 0; i < BACKUP_CODE_LENGTH; i++) {
    if (i === 4) code += '-';
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * Génère tous les codes de backup
 */
export function generateAllBackupCodes(): BackupCode[] {
  const codes: BackupCode[] = [];
  const usedCodes = new Set<string>();

  while (codes.length < BACKUP_CODES_COUNT) {
    const code = generateBackupCode();
    if (!usedCodes.has(code)) {
      usedCodes.add(code);
      codes.push({ code, used: false });
    }
  }

  return codes;
}

// =============================================================================
// VÉRIFICATION TOTP
// =============================================================================

/**
 * Vérifie un code TOTP en utilisant l'algorithme HOTP
 */
export function verifyTOTP(userCode: string, secret: string): TOTPVerifyResult {
  if (!userCode || userCode.length !== TOTP_DIGITS || !/^\d+$/.test(userCode)) {
    return {
      valid: false,
      message: 'Format de code invalide',
    };
  }

  try {
    // Calculer le timestamp actuel en périodes de 30 secondes
    const counter = Math.floor(Date.now() / 1000 / TOTP_PERIOD);

    // Vérifier les fenêtres temporelles adjacentes (précédent, actuel, suivant)
    for (let i = -TOTP_WINDOW; i <= TOTP_WINDOW; i++) {
      const currentCounter = counter + i;
      const expectedCode = generateHOTP(secret, currentCounter);

      // Timing-safe comparison
      if (timingSafeEqual(userCode, expectedCode)) {
        return {
          valid: true,
          delta: i,
        };
      }
    }

    return {
      valid: false,
      message: 'Code invalide ou expiré',
    };
  } catch (error) {
    return {
      valid: false,
      message: 'Erreur de vérification',
    };
  }
}

/**
 * Génère un code HOTP
 */
function generateHOTP(secret: string, counter: number): string {
  // Décoder le secret hex en buffer
  const key = Buffer.from(secret, 'hex');

  // Convertir le counter en buffer 8 bytes (big-endian)
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeBigUInt64BE(BigInt(counter));

  // Calculer HMAC-SHA1
  const hmac = crypto.createHmac(TOTP_ALGORITHM, key);
  hmac.update(counterBuffer);
  const hash = hmac.digest();

  // Obtenir le dynamic truncation
  const offset = hash[hash.length - 1] & 0x0f;
  const binary =
    ((hash[offset] & 0x7f) << 24) |
    ((hash[offset + 1] & 0xff) << 16) |
    ((hash[offset + 2] & 0xff) << 8) |
    (hash[offset + 3] & 0xff);

  // Générer le code à 6 chiffres
  const otp = binary % Math.pow(10, TOTP_DIGITS);
  return otp.toString().padStart(TOTP_DIGITS, '0');
}

/**
 * Comparison à temps constant pour éviter les timing attacks
 */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }

  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

// =============================================================================
// VÉRIFICATION CODE DE BACKUP
// =============================================================================

/**
 * Vérifie un code de backup (insensible à la casse)
 */
export function verifyBackupCode(
  inputCode: string,
  backupCodes: BackupCode[]
): { valid: boolean; codeIndex: number; remainingCodes: number } {
  const normalizedInput = inputCode.toUpperCase().replace(/-/g, '');

  for (let i = 0; i < backupCodes.length; i++) {
    const code = backupCodes[i];

    if (!code.used) {
      const normalizedCode = code.code.replace(/-/g, '');

      // Utiliser timing-safe comparison
      if (
        normalizedInput.length === normalizedCode.length &&
        timingSafeEqual(normalizedInput, normalizedCode)
      ) {
        return {
          valid: true,
          codeIndex: i,
          remainingCodes: backupCodes.filter((c) => !c.used).length - 1,
        };
      }
    }
  }

  return {
    valid: false,
    codeIndex: -1,
    remainingCodes: backupCodes.filter((c) => !c.used).length,
  };
}

// =============================================================================
// UTILITAIRES BASE32
// =============================================================================

/**
 * Encode un buffer en base32 (RFC 4648)
 */
function base32Encode(buffer: Buffer): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ23456789';
  let result = '';
  let bits = 0;
  let value = 0;

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;

    while (bits >= 5) {
      bits -= 5;
      result += alphabet[(value >>> bits) & 0x1f];
    }
  }

  if (bits > 0) {
    result += alphabet[(value << (5 - bits)) & 0x1f];
  }

  return result;
}

// =============================================================================
// EXPORT PAR DÉFAUT
// =============================================================================

export default {
  generateTOTPSecret,
  generateOtpauthUrl,
  generateBackupCode,
  generateAllBackupCodes,
  verifyTOTP,
  verifyBackupCode,
  TOTP_DIGITS,
  TOTP_PERIOD,
};
