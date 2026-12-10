import { Router } from 'express';
import * as debtController from '../controllers/debt.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/rbac.middleware';
import { validate } from '../middlewares/validate.middleware';
import { PERMISSION_CODES } from '../constants/permissions';
import { idParamSchema } from '../validators/member.validator';
import {
  createDebtSchema,
  createRepaymentSchema,
  updateDebtSchema,
} from '../validators/debtCash.validator';

const router = Router();
router.use(authenticate);

router.get('/', requirePermissions(PERMISSION_CODES.DEBTS_READ), debtController.listDebts);
router.post(
  '/',
  requirePermissions(PERMISSION_CODES.DEBTS_WRITE),
  validate({ body: createDebtSchema }),
  debtController.createDebt,
);
router.get(
  '/:id',
  requirePermissions(PERMISSION_CODES.DEBTS_READ),
  validate({ params: idParamSchema }),
  debtController.getDebt,
);
router.put(
  '/:id',
  requirePermissions(PERMISSION_CODES.DEBTS_WRITE),
  validate({ params: idParamSchema, body: updateDebtSchema }),
  debtController.updateDebt,
);
router.delete(
  '/:id',
  requirePermissions(PERMISSION_CODES.DEBTS_DELETE),
  validate({ params: idParamSchema }),
  debtController.deleteDebt,
);
router.post(
  '/:id/repayments',
  requirePermissions(PERMISSION_CODES.DEBTS_WRITE),
  validate({ params: idParamSchema, body: createRepaymentSchema }),
  debtController.recordRepayment,
);
router.get(
  '/:id/repayments',
  requirePermissions(PERMISSION_CODES.DEBTS_READ),
  validate({ params: idParamSchema }),
  debtController.listRepayments,
);

export default router;
