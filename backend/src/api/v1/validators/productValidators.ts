import { z } from 'zod';

// Schéma de base pour les produits
const variantOptionsSchema = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .nullable()
  .transform((value) => {
    if (Array.isArray(value)) return value.length > 0 ? JSON.stringify(value) : null;
    return value ?? null;
  });
 
const baseProductSchema = z.object({
  name: z
    .string()
    .min(1, 'Le nom du produit est requis')
    .max(100, 'Le nom ne peut pas dépasser 100 caractères'),

  description: z
    .string()
    .max(1000, 'La description ne peut pas dépasser 1000 caractères')
    .optional(),

  price: z
    .number()
    .positive('Le prix doit être positif')
    .max(999999.99, 'Le prix ne peut pas dépasser 999999.99'),

  original_price: z
    .number()
    .positive('Le prix original doit être positif')
    .max(999999.99, 'Le prix original ne peut pas dépasser 999999.99')
    .nullable()
    .optional(),

  discount: z
    .number()
    .min(0, 'La remise ne peut pas être négative')
    .max(100, 'La remise ne peut pas dépasser 100%')
    .nullable()
    .optional(),

  category_id: z
    .number()
    .int("L'ID de la catégorie doit être un entier")
    .positive("L'ID de la catégorie doit être positif")
    .optional(),

  unit: z
    .string()
    .min(1, "L'unité est requise")
    .max(20, "L'unité ne peut pas dépasser 20 caractères")
    .default('pièce'),

  stock: z
    .number()
    .int('Le stock doit être un entier')
    .min(0, 'Le stock ne peut pas être négatif')
    .default(0),

  is_active: z.boolean().default(true),

  is_featured: z.boolean().optional().default(false),

  has_variants: z.boolean().optional().default(false),
  
  colors: variantOptionsSchema,
  
  sizes: variantOptionsSchema,
  
  weights: variantOptionsSchema,

  images: z.array(z.any()).optional(), // Images uploadées
});

// Schéma de validation pour la création d'un produit
export const createProductSchema = baseProductSchema.refine(
  (data) => {
    // Validation croisée : original_price peut être >= ou <= price
    // Le prix de vente (price) est toujours le prix final
    // original_price est le prix de référence (peut être supérieur ou inférieur)
    if (data.original_price !== undefined && data.price !== undefined) {
      // Accepter les deux cas - le système affichera ou non la remise selon le cas
      return true;
    }
    return true;
  },
  {
    message: 'Les prix sont invalides',
    path: ['original_price'],
  }
);

// Schéma de validation pour la mise à jour d'un produit
export const updateProductSchema = baseProductSchema.partial().refine(
  (data) => {
    // Validation flexible : original_price peut être >= ou <= price
    if (data.original_price !== undefined && data.price !== undefined) {
      return true; // Accepter les deux cas
    }
    return true;
  },
  {
    message: 'Les prix sont invalides',
    path: ['original_price'],
  }
);

// Schéma de validation pour les paramètres de requête
export const productQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? Math.min(parseInt(val), 100) : 20)),
  search: z.string().optional(),
  category_id: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val) : undefined)),
  is_active: z
    .string()
    .optional()
    .transform((val) => (val ? val === 'true' : undefined)),
  min_price: z
    .string()
    .optional()
    .transform((val) => (val ? parseFloat(val) : undefined)),
  max_price: z
    .string()
    .optional()
    .transform((val) => (val ? parseFloat(val) : undefined)),
  min_stock: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val) : undefined)),
  max_stock: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val) : undefined)),
  include_deleted: z
    .string()
    .optional()
    .transform((val) => val === 'true'),
  sort_by: z
    .enum(['created_at', 'name', 'price', 'stock', 'updated_at'])
    .optional()
    .default('created_at'),
  sort_order: z.enum(['asc', 'desc']).optional().default('desc'),
});

// Schéma de validation pour les opérations en lot
export const bulkOperationSchema = z.object({
  product_ids: z.array(z.number().int().positive()).min(1, 'Au moins un ID de produit est requis'),
});

// Schéma de validation pour le changement de statut
export const toggleStatusSchema = z.object({
  is_active: z.boolean(),
});

// Schéma de validation pour les opérations bulk de changement de catégorie
export const bulkChangeCategorySchema = z.object({
  product_ids: z.array(z.number().int().positive()).min(1, 'Au moins un ID de produit est requis'),
  category_id: z.number().int().positive("L'ID de la catégorie doit être positif"),
});

// Schéma de validation pour les opérations bulk de mise à jour du stock
export const bulkUpdateStockSchema = z.object({
  product_ids: z.array(z.number().int().positive()).min(1, 'Au moins un ID de produit est requis'),
  stock: z.number().int().min(0, 'Le stock ne peut pas être négatif'),
});

// Schéma de validation pour l'upload d'image produit
export const uploadProductImageSchema = z.object({
  is_main: z
    .string()
    .optional()
    .transform((val) => val === 'true'),
});

// Types dérivés des schémas
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductQueryInput = z.infer<typeof productQuerySchema>;
export type BulkOperationInput = z.infer<typeof bulkOperationSchema>;
export type ToggleStatusInput = z.infer<typeof toggleStatusSchema>;
export type BulkChangeCategoryInput = z.infer<typeof bulkChangeCategorySchema>;
export type BulkUpdateStockInput = z.infer<typeof bulkUpdateStockSchema>;
export type UploadProductImageInput = z.infer<typeof uploadProductImageSchema>;
