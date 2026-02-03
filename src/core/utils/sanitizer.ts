import DOMPurify from 'dompurify';

// Créer une instance de DOMPurify pour le serveur
// Utiliser un DOM mock pour les tests ou un DOM réel si disponible
let DOMPurifyServer: any;

try {
  // Essayer d'importer JSDOM pour l'environnement Node.js
  const { JSDOM } = require('jsdom');
  const window = new JSDOM('').window;
  DOMPurifyServer = DOMPurify(window as any);
} catch (error) {
  // Fallback pour les environnements où JSDOM n'est pas disponible (tests)
  DOMPurifyServer = {
    sanitize: (input: string) => input.replace(/<[^>]*>/g, ''), // Sanitisation basique
  };
}

export class Sanitizer {
  /**
   * Sanitise une chaîne de caractères pour prévenir les attaques XSS
   */
  static sanitizeString(input: string): string {
    if (typeof input !== 'string') {
      return '';
    }

    // Supprimer les espaces inutiles
    const trimmed = input.trim();

    // Sanitiser avec DOMPurify
    const sanitized = DOMPurifyServer.sanitize(trimmed, {
      ALLOWED_TAGS: [], // Pas de tags HTML autorisés
      ALLOWED_ATTR: [], // Pas d'attributs autorisés
    });

    return sanitized;
  }

  /**
   * Sanitise un objet en appliquant la sanitisation à toutes les propriétés string
   */
  static sanitizeObject(obj: any): any {
    if (obj === null || obj === undefined) {
      return obj;
    }

    if (typeof obj === 'string') {
      return this.sanitizeString(obj);
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => this.sanitizeObject(item));
    }

    if (typeof obj === 'object') {
      const sanitized: any = {};
      for (const [key, value] of Object.entries(obj)) {
        sanitized[key] = this.sanitizeObject(value);
      }
      return sanitized;
    }

    return obj;
  }

  /**
   * Sanitise spécifiquement les champs de formulaire utilisateur
   */
  static sanitizeUserInput(input: any): any {
    const sanitized = this.sanitizeObject(input);

    // Validation supplémentaire pour les champs sensibles
    if (sanitized.email) {
      sanitized.email = sanitized.email.toLowerCase().trim();
    }

    if (sanitized.phone) {
      // Garder seulement les chiffres et quelques caractères spéciaux
      sanitized.phone = sanitized.phone.replace(/[^\d+\-\s()]/g, '');
    }

    return sanitized;
  }
}
