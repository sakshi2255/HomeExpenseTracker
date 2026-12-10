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
  requirePermissions(PERMISSION_CODES.PERSONAL_EXPENSES_READ),
  validate({ query: listExpensesQuerySchema }),
  expenseController.listPersonalExpenses,
);
router.post(
  '/',
  requirePermissions(PERMISSION_CODES.PERSONAL_EXPENSES_WRITE),
  validate({ body: createExpenseSchema }),
  expenseController.createPersonalExpense,
);
router.get(
  '/:id',
  requirePermissions(PERMISSION_CODES.PERSONAL_EXPENSES_READ),
  validate({ params: idParamSchema }),
  expenseController.getPersonalExpense,
);
router.put(
  '/:id',
  requirePermissions(PERMISSION_CODES.PERSONAL_EXPENSES_WRITE),
  validate({ params: idParamSchema, body: updateExpenseSchema }),
  expenseController.updatePersonalExpense,
);
router.delete(
  '/:id',
  requirePermissions(PERMISSION_CODES.PERSONAL_EXPENSES_DELETE),
  validate({ params: idParamSchema }),
  expenseController.deletePersonalExpense,
);
router.post(
  '/:id/attachments',
  requirePermissions(PERMISSION_CODES.PERSONAL_EXPENSES_WRITE),
  validate({ params: idParamSchema }),
  receiptUpload.single('receipt'),
  expenseController.uploadPersonalAttachment,
);

export default router;
