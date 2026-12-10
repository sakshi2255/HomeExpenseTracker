import { Router } from 'express';
import * as adminController from '../controllers/admin.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { idParamSchema } from '../validators/member.validator';
import { updateNotificationPrefsSchema } from '../validators/admin.validator';

const router = Router();
router.use(authenticate);

router.get('/', adminController.listNotifications);
router.patch('/:id/read', validate({ params: idParamSchema }), adminController.markNotificationRead);
router.put(
  '/preferences',
  validate({ body: updateNotificationPrefsSchema }),
  adminController.updateNotificationPreferences,
);

export default router;
