import { Router } from 'express';
import * as salaryController from '../controllers/salary.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/rbac.middleware';
import { validate } from '../middlewares/validate.middleware';
import { PERMISSION_CODES } from '../constants/permissions';
import { idParamSchema } from '../validators/common.validator';
import {
  createSalarySchema,
  creditSalarySchema,
  updateSalarySchema,
} from '../validators/salary.validator';

const router = Router();
router.use(authenticate);

router.get('/', requirePermissions(PERMISSION_CODES.SALARIES_READ), salaryController.listSalaries);
router.post(
  '/',
  requirePermissions(PERMISSION_CODES.SALARIES_WRITE),
  validate({ body: createSalarySchema }),
  salaryController.createSalary,
);
router.put(
  '/:id',
  requirePermissions(PERMISSION_CODES.SALARIES_WRITE),
  validate({ params: idParamSchema, body: updateSalarySchema }),
  salaryController.updateSalary,
);
router.delete(
  '/:id',
  requirePermissions(PERMISSION_CODES.SALARIES_WRITE),
  validate({ params: idParamSchema }),
  salaryController.deleteSalary,
);
router.post(
  '/:id/credit',
  requirePermissions(PERMISSION_CODES.SALARIES_WRITE),
  validate({ params: idParamSchema, body: creditSalarySchema }),
  salaryController.creditSalary,
);
router.delete(
  '/credits/:id',
  requirePermissions(PERMISSION_CODES.SALARIES_WRITE),
  validate({ params: idParamSchema }),
  salaryController.deleteSalaryCredit,
);

export default router;
