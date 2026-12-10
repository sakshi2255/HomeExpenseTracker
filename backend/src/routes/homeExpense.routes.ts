import { Router } from 'express';
import * as expenseController from '../controllers/expense.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/rbac.middleware';
import { receiptUpload } from '../middlewares/upload.middleware';
import { validate } from '../middlewares/validate.middleware';
import { PERMISSION_CODES } from '../constants/permissions';
import { idParamSchema } from '../validators/member.validator';
import {
  createExpenseSchema,
  listExpensesQuerySchema,
  updateExpenseSchema,
} from '../validators/expense.validator';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  requirePermissions(PERMISSION_CODES.HOME_EXPENSES_READ),
  validate({ query: listExpensesQuerySchema }),
  expenseController.listHomeExpenses,
);
router.post(
  '/',
  requirePermissions(PERMISSION_CODES.HOME_EXPENSES_WRITE),
  validate({ body: createExpenseSchema }),
  expenseController.createHomeExpense,
);
router.get(
  '/:id',
  requirePermissions(PERMISSION_CODES.HOME_EXPENSES_READ),
  validate({ params: idParamSchema }),
  expenseController.getHomeExpense,
);
router.put(
  '/:id',
  requirePermissions(PERMISSION_CODES.HOME_EXPENSES_WRITE),
  validate({ params: idParamSchema, body: updateExpenseSchema }),
  expenseController.updateHomeExpense,
);
router.delete(
  '/:id',
  requirePermissions(PERMISSION_CODES.HOME_EXPENSES_DELETE),
  validate({ params: idParamSchema }),
  expenseController.deleteHomeExpense,
);
router.post(
  '/:id/attachments',
  requirePermissions(PERMISSION_CODES.HOME_EXPENSES_WRITE),
  validate({ params: idParamSchema }),
  receiptUpload.single('receipt'),
  expenseController.uploadHomeAttachment,
);

export default router;
