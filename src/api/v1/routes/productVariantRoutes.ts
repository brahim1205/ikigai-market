import { Router } from 'express';
import { productVariantController } from '../controllers/productVariantController';
import { authenticate, authorize } from '../../../core/middlewares/auth';
import { validateRequest } from '../../../core/middlewares/validation';
import { z } from 'zod';

const router = Router();

// Schemas de validation
const variantSchema = z.object({
  color: z.string().optional(),
  size: z.string().optional(),
  weight: z.string().optional(),
  price: z.number().positive().optional(),
  original_price: z.number().positive().optional(),
  stock: z.number().int().min(0).optional(),
  sku: z.string().optional(),
  image: z.string().url().optional(),
});

const bulkVariantsSchema = z.object({
  variants: z.array(variantSchema).min(1),
});

const updateVariantSchema = variantSchema.partial().extend({
  is_active: z.boolean().optional(),
});

// Routes publiques
router.get('/:productId/variants', productVariantController.getVariants);
router.get('/:productId/variants/options', productVariantController.getOptions);
router.get('/:productId/variants/:id', productVariantController.getVariantById);

// Routes protégées (admin)
router.post(
  '/:productId/variants',
  authenticate,
  authorize('admin'),
  validateRequest(variantSchema),
  productVariantController.createVariant
);

router.post(
  '/:productId/variants/bulk',
  authenticate,
  authorize('admin'),
  validateRequest(bulkVariantsSchema),
  productVariantController.createBulkVariants
);

router.put(
  '/:productId/variants/:id',
  authenticate,
  authorize('admin'),
  validateRequest(updateVariantSchema),
  productVariantController.updateVariant
);

router.delete(
  '/:productId/variants/:id',
  authenticate,
  authorize('admin'),
  productVariantController.deleteVariant
);

router.delete(
  '/:productId/variants',
  authenticate,
  authorize('admin'),
  productVariantController.deleteAllVariants
);

export default router;
