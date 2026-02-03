import { Router } from 'express';
import { adminSettingsController } from '../controllers/adminSettingsController';
import { authenticate, authorize } from '../../../core/middlewares/auth';

const router = Router();

// Toutes les routes admin settings nécessitent l'authentification et le rôle admin
router.use(authenticate);
router.use(authorize('ADMIN'));

// Routes pour la gestion des settings admin
router.get('/', adminSettingsController.getAllSettings);
router.get('/:key', adminSettingsController.getSettingsByKey);
router.put('/', adminSettingsController.updateSettings);

export default router;
