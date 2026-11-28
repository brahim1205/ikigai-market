import { Router } from 'express';
import { adminSettingsController } from '../controllers/adminSettingsController';
import { authenticate, authorize } from '../../../core/middlewares/auth';

const router = Router();

// Lecture publique strictement limitée au mode maintenance.
router.get('/public/maintenance', adminSettingsController.getPublicMaintenanceStatus);

// Toutes les routes admin settings nécessitent l'authentification et le rôle admin
router.use(authenticate);
router.use(authorize('admin'));

// Routes pour la gestion des settings admin
router.get('/', adminSettingsController.getAllSettings);
router.get('/:key', adminSettingsController.getSettingsByKey);
router.put('/', adminSettingsController.updateSettings);

export default router;
