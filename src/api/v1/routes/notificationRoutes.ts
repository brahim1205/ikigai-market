import { Router } from 'express';
import { NotificationController } from '../controllers/notificationController';
import { authenticate, authorize } from '../../../core/middlewares/auth';

const router = Router();
const notificationController = new NotificationController();

// GET /api/v1/admin/notifications/stream - Stream SSE pour les notifications
// Note: Authentification gérée dans le contrôleur pour supporter query params (SSE ne supporte pas les headers)
router.get('/admin/notifications/stream', notificationController.streamNotifications);

// Routes admin protégées (POST /test)
//router.use('/admin', authenticate, authorize('admin'));

// POST /api/v1/admin/notifications/test - Envoyer une notification de test
router.post(
  '/admin/notifications/test',
  authenticate,
  authorize('admin'),
  notificationController.sendTestNotification
);

export default router;
