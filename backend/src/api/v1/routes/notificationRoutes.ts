import { Router } from 'express';
import { NotificationController } from '../controllers/notificationController';
import { authenticate, authorize } from '../../../core/middlewares/auth';

const router = Router();
const notificationController = new NotificationController();

// GET /api/v1/admin/notifications/stream - Stream SSE pour les notifications
router.get(
  '/admin/notifications/stream',
  authenticate,
  authorize('admin'),
  notificationController.streamNotifications
);

// GET /api/v1/admin/notifications - Récupérer les notifications depuis la base de données
router.get(
  '/admin/notifications',
  authenticate,
  authorize('admin'),
  notificationController.getNotifications
);

// PATCH /api/v1/admin/notifications/:id/read - Marquer une notification comme lue
router.patch(
  '/admin/notifications/:id/read',
  authenticate,
  authorize('admin'),
  notificationController.markAsRead
);

// PATCH /api/v1/admin/notifications/read-all - Marquer toutes les notifications comme lues
router.patch(
  '/admin/notifications/read-all',
  authenticate,
  authorize('admin'),
  notificationController.markAllAsRead
);

// POST /api/v1/admin/notifications/test - Envoyer une notification de test
router.post(
  '/admin/notifications/test',
  authenticate,
  authorize('admin'),
  notificationController.sendTestNotification
);

export default router;
