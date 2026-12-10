import { Router } from 'express';
import * as masterDataController from '../controllers/masterData.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/rbac.middleware';
import { validate } from '../middlewares/validate.middleware';
import { PERMISSION_CODES } from '../constants/permissions';
import { idParamSchema } from '../validators/member.validator';
import {
  createPaymentSourceSchema,
  updatePaymentSourceSchema,
} from '../validators/masterData.validator';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  requirePermissions(PERMISSION_CODES.PAYMENT_SOURCES_READ),
  masterDataController.listPaymentSources,
);
router.post(
  '/',
  requirePermissions(PERMISSION_CODES.PAYMENT_SOURCES_WRITE),
  validate({ body: createPaymentSourceSchema }),
  masterDataController.createPaymentSource,
);
router.put(
  '/:id',
  requirePermissions(PERMISSION_CODES.PAYMENT_SOURCES_WRITE),
  validate({ params: idParamSchema, body: updatePaymentSourceSchema }),
  masterDataController.updatePaymentSource,
);
router.delete(
  '/:id',
  requirePermissions(PERMISSION_CODES.PAYMENT_SOURCES_WRITE),
  validate({ params: idParamSchema }),
  masterDataController.deletePaymentSource,
);

export default router;
