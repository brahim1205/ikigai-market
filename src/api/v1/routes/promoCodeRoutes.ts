import { Router } from 'express';
import { PromoCodeController } from '../controllers/promoCodeController';
import { authenticate, authorize } from '../../../core/middlewares/auth';
import { validateRequest } from '../../../core/middlewares/validation';

const router = Router();
const promoCodeController = new PromoCodeController();

// Routes admin (protégées)
router.use('/admin', authenticate, authorize('admin'));

// GET /api/v1/admin/promo-codes
router.get('/admin/promo-codes', promoCodeController.getPromoCodes);

// GET /api/v1/admin/promo-codes/stats
router.get('/admin/promo-codes/stats', promoCodeController.getPromoCodeStats);

// GET /api/v1/admin/promo-codes/:id
router.get('/admin/promo-codes/:id', promoCodeController.getPromoCodeById);

// POST /api/v1/admin/promo-codes
router.post('/admin/promo-codes', promoCodeController.createPromoCode);

// PUT /api/v1/admin/promo-codes/:id
router.put('/admin/promo-codes/:id', promoCodeController.updatePromoCode);

// DELETE /api/v1/admin/promo-codes/:id
router.delete('/admin/promo-codes/:id', promoCodeController.deletePromoCode);

// Routes client (protégées)
router.use('/client', authenticate);

// POST /api/v1/client/promo-codes/validate
router.post('/client/promo-codes/validate', promoCodeController.validatePromoCode);

export default router;
