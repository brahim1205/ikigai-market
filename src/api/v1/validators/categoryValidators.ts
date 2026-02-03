import { z } from 'zod';

// Schéma de validation pour la création d'une catégorie
export const createCategorySchema = z.object({
  name: z
    .string()
    .min(1, 'Le nom de la catégorie est requis')
    .max(100, 'Le nom ne peut pas dépasser 100 caractères'),

  slug: z
    .string()
    .min(1, 'Le slug est requis')
    .max(100, 'Le slug ne peut pas dépasser 100 caractères')
    .regex(
      /^[a-z0-9-]+$/,
      'Le slug ne peut contenir que des lettres minuscules, chiffres et tirets'
    ),

  description: z.string().max(500, 'La description ne peut pas dépasser 500 caractères').optional(),

  icon: z.enum([
    // Icônes en français
    'Panier',
    'Carotte',
    'Gateau',
    'Vin',
    'Ustensiles',
    'Cafe',
    'Refrigerateur',
    'Sante',
    'Pomme',
    'Feuille',
    'Biere',
    'Pain',
    'Crevettes',
    'Soupe',
    'Poulet',
    'Poisson',
    'Salade',
    'Lait',
    'Fromage',
    'Oeuf',
    'Biscuit',
    'Restaurant',
    'Pizza',
    'Sandwich',
    'Croissant',
    'Poubelle',
    'Piment',
    'Epice',
    'FruitsDeMer',
  ]),

  color: z.enum([
    'from-orange-500 to-orange-600',
    'from-green-500 to-green-600',
    'from-blue-500 to-blue-600',
    'from-red-500 to-red-600',
    'from-purple-500 to-purple-600',
    'from-cyan-500 to-cyan-600',
    'from-indigo-500 to-indigo-600',
    'from-emerald-500 to-emerald-600',
    'from-amber-500 to-amber-600',
    'from-pink-500 to-pink-600',
  ]),

  parent_id: z
    .number()
    .int("L'ID de la catégorie parente doit être un entier")
    .positive("L'ID de la catégorie parente doit être positif")
    .optional(),

  display_order: z
    .number()
    .int("L'ordre d'affichage doit être un entier")
    .min(0, "L'ordre d'affichage doit être positif")
    .default(0),

  is_active: z.boolean().default(true),
});

// Schéma de validation pour la mise à jour d'une catégorie
export const updateCategorySchema = createCategorySchema.partial();

// Schéma de validation pour les paramètres de requête
export const categoryQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? Math.min(parseInt(val), 100) : 20)),
  search: z.string().optional(),
  parent_id: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val) : undefined)),
  is_active: z
    .string()
    .optional()
    .transform((val) => (val ? val === 'true' : undefined)),
  include_deleted: z
    .string()
    .optional()
    .transform((val) => val === 'true'),
  sort_by: z.enum(['name', 'display_order', 'created_at']).optional().default('created_at'),
  sort_order: z.enum(['asc', 'desc']).optional().default('desc'),
});

// Schéma de validation pour les opérations en lot
export const bulkOperationSchema = z.object({
  category_ids: z
    .array(z.number().int().positive())
    .min(1, 'Au moins un ID de catégorie est requis'),
});

// Schéma de validation pour le changement de statut
export const toggleStatusSchema = z.object({
  is_active: z.boolean(),
});

// Types dérivés des schémas
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CategoryQueryInput = z.infer<typeof categoryQuerySchema>;
export type BulkOperationInput = z.infer<typeof bulkOperationSchema>;
export type ToggleStatusInput = z.infer<typeof toggleStatusSchema>;
