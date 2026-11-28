import { Router } from 'express';
import { NewsletterController } from '../controllers/newsletterController';
import { authenticate, authorize } from '../../../core/middlewares/auth';

const router = Router();
const newsletterController = new NewsletterController();

router.post('/subscribe', newsletterController.subscribe);
router.post('/unsubscribe', newsletterController.unsubscribe);

router.use(authenticate);
router.use(authorize('admin'));

router.get('/subscribers', newsletterController.getSubscribers);

export default router;
