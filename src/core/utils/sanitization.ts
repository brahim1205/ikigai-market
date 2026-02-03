// =============================================================================
// SÉCURITÉ - SANITIZATION DES LOGS
// =============================================================================
// Empêche l'injection de données malveillantes dans les logs
// Nettoie les données sensibles et les caractères spéciaux

// =============================================================================
// CONSTANTES ET PATTERNS
// =============================================================================

// Patterns de données sensibles à masquer
const SENSITIVE_PATTERNS = {
  // Patterns regex pour données sensibles
  EMAIL: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,

  // Numéro de carte bancaire (format standard)
  CREDIT_CARD: /\b(?:\d[ -]*?){13,16}\b/g,

  // Numéro de téléphone (formats internationaux)
  PHONE: /(?:\+?(\d{1,3}))?[-. (]*(\d{3})[-. )]*(\d{3})[-. ]*(\d{4})(?: *x(\d+))?/g,

  // Mot de passe (dans les chaînes de query ou body)
  PASSWORD: /(?:"password"|'password'|password)["']?\s*[:=]\s*["']?([^"'},\]]+)["']?/gi,

  // Clés API (formats courants)
  API_KEY: /\b((?:sk|pk|api|key|token|secret)[-_][a-zA-Z0-9]{16,})/gi,

  // JWT Token
  JWT: /\beyJ[a-zA-Z0-9_-]*\.eyJ[a-zA-Z0-9_-]*\.[a-zA-Z0-9_-]*\b/g,

  // Coordonnées bancaires
  IBAN: /[A-Z]{2}\d{2}[A-Z0-9]{4}\d{7}([A-Z0-9]?){0,16}/g,

  // Numéro de sécurité sociale (format français)
  SSN: /\b[12]\d{2}(0[1-9]|1[0-2])(2[AB]|[0-9]\d)\d{3}\d{3}\b/g,
};

// Symboles de remplacement
const MASKING_CHAR = '•';
const MASKED_VALUE = '[MASQUÉ]';

// Longueur minimale pour le masquage partiel
const MIN_LENGTH_FOR_PARTIAL_MASK = 4;

// =============================================================================
// FONCTIONS DE NETTOYAGE
// =============================================================================

/**
 * Masque les données sensibles dans une chaîne
 */
function maskSensitiveData(input: string): string {
  if (!input || typeof input !== 'string') {
    return input;
  }

  let result = input;

  // Masquer les emails (ex: j***@ex***.com)
  result = result.replace(SENSITIVE_PATTERNS.EMAIL, (match) => {
    const parts = match.split('@');
    if (parts.length === 2) {
      const localPart = parts[0];
      const domain = parts[1];
      const maskedLocal =
        localPart.length > 1
          ? localPart[0] + MASKING_CHAR.repeat(localPart.length - 1)
          : MASKING_CHAR;
      const domainParts = domain.split('.');
      const maskedDomain =
        domainParts[0].length > 1
          ? domainParts[0][0] + MASKING_CHAR.repeat(domainParts[0].length - 1)
          : MASKING_CHAR;
      return `${maskedLocal}@${maskedDomain}.${domainParts.slice(1).join('.')}`;
    }
    return MASKED_VALUE;
  });

  // Masquer les numéros de carte bancaire
  result = result.replace(SENSITIVE_PATTERNS.CREDIT_CARD, (match) => {
    const digits = match.replace(/\D/g, '');
    if (digits.length >= 13) {
      return `•••• •••• •••• ${digits.slice(-4)}`;
    }
    return MASKED_VALUE;
  });

  // Masquer les mots de passe
  result = result.replace(SENSITIVE_PATTERNS.PASSWORD, () => MASKED_VALUE);

  // Masquer les JWT tokens
  result = result.replace(SENSITIVE_PATTERNS.JWT, () => 'eyJ[MASKED_TOKEN]');

  // Masquer les IBAN
  result = result.replace(SENSITIVE_PATTERNS.IBAN, (match) => {
    if (match.length > 8) {
      return match.substring(0, 4) + MASKING_CHAR.repeat(match.length - 8) + match.slice(-4);
    }
    return MASKED_VALUE;
  });

  // Masquer les clés API
  result = result.replace(SENSITIVE_PATTERNS.API_KEY, () => '[API_KEY_MASKED]');

  return result;
}

// Table de caractères de contrôle à supprimer
const CONTROL_CHARS_TO_REMOVE =
  '\x00\x01\x02\x03\x04\x05\x06\x07\x08\x0B\x0C\x0E\x0F\x10\x11\x12\x13\x14\x15\x16\x17\x18\x19\x1A\x1B\x1C\x1D\x1E\x1F\x7F';

/**
 * Supprime les caractères de contrôle et Unicode malveillants
 */
function removeControlChars(input: string): string {
  if (!input || typeof input !== 'string') {
    return input;
  }

  // Supprimer les caractères de contrôle (sauf newline, tab, carriage return)
  let result = '';
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    // Garder tab, newline et carriage return
    if (char === '\t' || char === '\n' || char === '\r') {
      result += char;
    } else if (!CONTROL_CHARS_TO_REMOVE.includes(char)) {
      result += char;
    }
  }
  return result;
}

/**
 * Neutralise les tentatives d'injection de log
 */
function preventLogInjection(input: string): string {
  if (!input || typeof input !== 'string') {
    return input;
  }

  // Limiter la longueur
  const maxLength = 10000;
  if (input.length > maxLength) {
    input = input.substring(0, maxLength);
  }

  // Échapper les caractères spéciaux pour éviter l'injection dans les logs
  return input
    .replace(/\r?\n/g, ' ') // Remplacer les newlines par des espaces
    .replace(new RegExp(`[${CONTROL_CHARS_TO_REMOVE}]`, 'g'), '') // Supprimer les caractères de contrôle
    .replace(/%0[ADad]/g, '') // Supprimer les encodages de nouvelle ligne URL
    .replace(/\0/g, ''); // Supprimer les bytes nuls
}

/**
 * Tronque les chaînes trop longues
 */
function truncateString(input: string, maxLength: number = 1000): string {
  if (!input || typeof input !== 'string') {
    return input;
  }

  if (input.length > maxLength) {
    return input.substring(0, maxLength) + '...';
  }

  return input;
}

// =============================================================================
// FONCTIONS PRINCIPALES
// =============================================================================

/**
 * Nettoie un objet complet (récursif)
 */
export function sanitizeObject(obj: any, maxDepth: number = 10, currentDepth: number = 0): any {
  if (currentDepth > maxDepth) {
    return '[MAX_DEPTH_REACHED]';
  }

  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj === 'string') {
    let sanitized = maskSensitiveData(obj);
    sanitized = removeControlChars(sanitized);
    sanitized = preventLogInjection(sanitized);
    return sanitized;
  }

  if (typeof obj === 'number' || typeof obj === 'boolean') {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item, maxDepth, currentDepth + 1));
  }

  if (typeof obj === 'object') {
    const sanitized: any = {};

    for (const [key, value] of Object.entries(obj)) {
      // Masquer les clés sensibles
      const lowerKey = key.toLowerCase();
      const isSensitive =
        lowerKey.includes('password') ||
        lowerKey.includes('secret') ||
        lowerKey.includes('token') ||
        lowerKey.includes('key') ||
        lowerKey.includes('credential') ||
        lowerKey.includes('cvv') ||
        lowerKey.includes('card');

      if (isSensitive) {
        sanitized[key] = '[REDACTED]';
      } else {
        sanitized[key] = sanitizeObject(value, maxDepth, currentDepth + 1);
      }
    }

    return sanitized;
  }

  return obj;
}

/**
 * Nettoie un message de log
 */
export function sanitizeLogMessage(
  message: string,
  context?: any
): { message: string; context?: any } {
  // Nettoyer le message
  let sanitizedMessage = preventLogInjection(message);
  sanitizedMessage = removeControlChars(sanitizedMessage);
  sanitizedMessage = maskSensitiveData(sanitizedMessage);
  sanitizedMessage = truncateString(sanitizedMessage, 2000);

  // Nettoyer le contexte si présent
  let sanitizedContext: any;
  if (context) {
    sanitizedContext = sanitizeObject(context);
  }

  return {
    message: sanitizedMessage,
    context: sanitizedContext,
  };
}

/**
 * Nettoie les données pour les logs d'erreur
 */
export function sanitizeError(error: any): any {
  if (!error) {
    return error;
  }

  // Si c'est une Error standard
  if (error instanceof Error) {
    return {
      name: error.name,
      message: sanitizeLogMessage(error.message).message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    };
  }

  // Sinon, nettoyer comme un objet
  return sanitizeObject(error);
}

/**
 * Formate un objet pour le logging sécurisé
 */
export function formatForLogging(obj: any): string {
  const sanitized = sanitizeObject(obj);
  return JSON.stringify(sanitized, null, 2);
}

/**
 * Crée un logger sécurisé avec sanitization automatique
 */
export function createSecureLogger(prefix: string = '') {
  return {
    info: (message: string, context?: any) => {
      const { message: sanitizedMsg, context: sanitizedCtx } = sanitizeLogMessage(message, context);
      console.log(`[INFO${prefix ? ` ${prefix}` : ''}] ${sanitizedMsg}`, sanitizedCtx || '');
    },

    warn: (message: string, context?: any) => {
      const { message: sanitizedMsg, context: sanitizedCtx } = sanitizeLogMessage(message, context);
      console.warn(`[WARN${prefix ? ` ${prefix}` : ''}] ${sanitizedMsg}`, sanitizedCtx || '');
    },

    error: (message: string, error?: any) => {
      const { message: sanitizedMsg } = sanitizeLogMessage(message);
      const sanitizedError = sanitizeError(error);
      console.error(`[ERROR${prefix ? ` ${prefix}` : ''}] ${sanitizedMsg}`, sanitizedError || '');
    },

    debug: (message: string, context?: any) => {
      if (process.env.NODE_ENV !== 'production') {
        const { message: sanitizedMsg, context: sanitizedCtx } = sanitizeLogMessage(
          message,
          context
        );
        console.debug(`[DEBUG${prefix ? ` ${prefix}` : ''}] ${sanitizedMsg}`, sanitizedCtx || '');
      }
    },
  };
}

// =============================================================================
// FONCTIONS SPÉCIALISÉES
// =============================================================================

/**
 * Nettoie les données d'une requête HTTP pour les logs
 */
export function sanitizeRequest(req: any): any {
  // Créer une copie shallow
  const sanitized: any = {
    method: req.method,
    url: req.url,
    path: req.path,
    query: sanitizeObject(req.query),
    ip: req.ip || req.connection?.remoteAddress,
    headers: {
      // Ne garder que les headers non-sensibles
      'content-type': req.headers['content-type'],
      'user-agent': req.headers['user-agent'],
      accept: req.headers['accept'],
      authorization: req.headers['authorization'] ? '[PRESENT]' : undefined,
    },
  };

  // Ne pas logger le body complet si contains des données sensibles
  // mais on peut logger le type et une version sanitize
  if (req.body) {
    sanitized.bodyType = typeof req.body;
    sanitized.bodyKeys = Object.keys(req.body);
    // Note: le body complet n'est PAS loggé pour éviter les fuites
  }

  return sanitized;
}

/**
 * Nettoie les données utilisateur pour les logs (GDPR compliance)
 */
export function sanitizeUserData(user: any): any {
  if (!user) return user;

  return {
    id: user.id || user._id,
    email: user.email ? maskSensitiveData(user.email) : undefined,
    role: user.role,
    createdAt: user.createdAt,
    // Ne pas logger: password, tokens, addresses complètes, etc.
  };
}

// =============================================================================
// EXPORT
// =============================================================================

export default {
  sanitizeObject,
  sanitizeLogMessage,
  sanitizeError,
  sanitizeRequest,
  sanitizeUserData,
  formatForLogging,
  createSecureLogger,
};
