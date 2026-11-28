// =============================================================================
// VALIDATION - SCHÉMAS ZOD POUR LES DATES ET DONNÉES TEMPORELLES
// =============================================================================
// Validation stricte des dates selon OWASP Input Validation Guidelines

import { z } from 'zod';

// =============================================================================
// CONSTANTES DE VALIDATION
// =============================================================================

// Date minimale: 1er janvier 2020
const MIN_DATE = new Date('2020-01-01');

// Date maximale: 5 ans dans le futur
const MAX_DATE = new Date(Date.now() + 5 * 365 * 24 * 60 * 60 * 1000);

// Plage de dates de livraison valide (1-30 jours)
const MIN_DELIVERY_DAYS = 1;
const MAX_DELIVERY_DAYS = 30;

// =============================================================================
// SCHÉMAS DE DATE
// =============================================================================

/**
 * Schéma pour une date ISO 8601 valide
 */
export const isoDateSchema = z
  .string()
  .datetime({ message: 'Format de date ISO 8601 requis (YYYY-MM-DDTHH:mm:ss.sssZ)' })
  .refine(
    (date) => {
      const parsed = new Date(date);
      return !isNaN(parsed.getTime());
    },
    { message: 'Date invalide' }
  )
  .refine(
    (date) => {
      const parsed = new Date(date);
      return parsed >= MIN_DATE;
    },
    { message: `La date doit être supérieure ou égale à ${MIN_DATE.toISOString()}` }
  )
  .refine(
    (date) => {
      const parsed = new Date(date);
      return parsed <= MAX_DATE;
    },
    { message: `La date doit être inférieure ou égale à ${MAX_DATE.toISOString()}` }
  );

/**
 * Schéma pour une date de naissance
 */
export const birthDateSchema = z
  .string()
  .datetime({ message: 'Format de date ISO 8601 requis' })
  .refine(
    (date) => {
      const parsed = new Date(date);
      const now = new Date();
      const minAge = 13; // Âge minimum
      const maxAge = 120;

      if (isNaN(parsed.getTime())) return false;
      if (parsed > now) return false; // Pas dans le futur

      const age = now.getFullYear() - parsed.getFullYear();
      return age >= minAge && age <= maxAge;
    },
    { message: 'Âge invalide (doit être entre 13 et 120 ans)' }
  );

/**
 * Schéma pour une date de commande
 */
export const orderDateSchema = z
  .string()
  .datetime({ message: 'Format de date ISO 8601 requis' })
  .refine(
    (date) => {
      const parsed = new Date(date);
      const now = new Date();
      const maxPastDays = 365; // Pas plus d'un an dans le passé

      if (isNaN(parsed.getTime())) return false;

      const diffMs = now.getTime() - parsed.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);

      return diffDays <= maxPastDays;
    },
    { message: 'La date de commande ne peut pas être antérieure à 1 an' }
  )
  .refine(
    (date) => {
      const parsed = new Date(date);
      return parsed <= new Date(); // Pas dans le futur
    },
    { message: 'La date de commande ne peut pas être dans le futur' }
  );

/**
 * Schéma pour une plage de dates
 */
export const dateRangeSchema = z
  .object({
    startDate: isoDateSchema,
    endDate: isoDateSchema,
  })
  .refine(
    (data) => {
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      return end >= start;
    },
    { message: 'La date de fin doit être supérieure ou égale à la date de début' }
  );

/**
 * Schéma pour les dates de livraison
 */
export const deliveryDateSchema = z
  .string()
  .datetime({ message: 'Format de date ISO 8601 requis' })
  .refine(
    (date) => {
      const parsed = new Date(date);
      const now = new Date();

      if (isNaN(parsed.getTime())) return false;

      // La livraison ne peut pas être dans le passé (tolérance: aujourd'hui)
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      return parsed >= today;
    },
    { message: 'La date de livraison ne peut pas être dans le passé' }
  )
  .refine(
    (date) => {
      const parsed = new Date(date);
      const maxDate = new Date();
      maxDate.setDate(maxDate.getDate() + MAX_DELIVERY_DAYS);

      return parsed <= maxDate;
    },
    { message: `La date de livraison ne peut pas être à plus de ${MAX_DELIVERY_DAYS} jours` }
  );

/**
 * Schéma pour les filtres de date (analytics, rapports)
 */
export const dateFilterSchema = z
  .object({
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
    period: z.enum(['today', 'week', 'month', 'quarter', 'year', 'custom']).optional(),
  })
  .refine(
    (data) => {
      // Si custom, les deux dates doivent être présentes
      if (data.period === 'custom') {
        return data.from !== undefined && data.to !== undefined;
      }
      return true;
    },
    { message: 'Les dates de début et de fin sont requises pour une période personnalisée' }
  );

/**
 * Schéma pour les horodatages (timestamps)
 */
export const timestampSchema = z
  .number()
  .int()
  .positive()
  .refine(
    (timestamp) => {
      const date = new Date(timestamp);
      return !isNaN(date.getTime());
    },
    { message: 'Timestamp invalide' }
  );

// =============================================================================
// FONCTIONS DE VALIDATION
// =============================================================================

/**
 * Valide une date et retourne le résultat formaté
 */
export function validateDate(
  dateString: string
): { success: true; data: Date } | { success: false; error: string } {
  const result = isoDateSchema.safeParse(dateString);

  if (result.success) {
    return { success: true, data: new Date(result.data) };
  }

  const firstError = result.error.issues[0];
  return { success: false, error: firstError?.message || 'Validation échouée' };
}

/**
 * Valide une plage de dates
 */
export function validateDateRange(
  startDate: string,
  endDate: string
): { success: true } | { success: false; error: string } {
  const result = dateRangeSchema.safeParse({ startDate, endDate });

  if (result.success) {
    return { success: true };
  }

  const firstError = result.error.issues[0];
  return { success: false, error: firstError?.message || 'Validation échouée' };
}

/**
 * Valide et parse une date avec timezone
 */
export function parseDateWithTimezone(dateString: string, timezone: string = 'UTC'): Date {
  // Créer une date à partir de la chaîne
  const date = new Date(dateString);

  if (isNaN(date.getTime())) {
    throw new Error('Date invalide');
  }

  // Retourner la date en UTC pour éviter les problèmes de timezone
  return new Date(date.toISOString());
}

/**
 * Sanitize une chaîne de date (prévention XSS)
 */
export function sanitizeDateInput(input: string): string {
  // Supprimer les caractères non-numériques sauf T, Z, :, -, .
  const sanitized = input.replace(/[^0-9T:Z.]-/gu, '');

  // Valider le format basique
  const datePattern = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{3})?Z)?$/;

  if (!datePattern.test(sanitized)) {
    throw new Error('Format de date invalide');
  }

  return sanitized;
}

// =============================================================================
// TYPES EXPORTÉS
// =============================================================================

export type ISODate = z.infer<typeof isoDateSchema>;
export type BirthDate = z.infer<typeof birthDateSchema>;
export type OrderDate = z.infer<typeof orderDateSchema>;
export type DateRange = z.infer<typeof dateRangeSchema>;
export type DeliveryDate = z.infer<typeof deliveryDateSchema>;
export type DateFilter = z.infer<typeof dateFilterSchema>;
export type Timestamp = z.infer<typeof timestampSchema>;

// =============================================================================
// EXPORT PAR DÉFAUT
// =============================================================================

export default {
  // Schémas
  isoDateSchema,
  birthDateSchema,
  orderDateSchema,
  dateRangeSchema,
  deliveryDateSchema,
  dateFilterSchema,
  timestampSchema,

  // Fonctions
  validateDate,
  validateDateRange,
  parseDateWithTimezone,
  sanitizeDateInput,

  // Constantes
  MIN_DATE,
  MAX_DATE,
  MIN_DELIVERY_DAYS,
  MAX_DELIVERY_DAYS,
};
