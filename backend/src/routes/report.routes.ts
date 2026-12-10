import { Router } from 'express';
import * as reportController from '../controllers/report.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/rbac.middleware';
import { validate } from '../middlewares/validate.middleware';
import { PERMISSION_CODES } from '../constants/permissions';
import { exportReportQuerySchema, reportFilterQuerySchema } from '../validators/admin.validator';

const router = Router();
router.use(authenticate);

router.get(
  '/dashboard',
  requirePermissions(PERMISSION_CODES.REPORTS_READ),
  validate({ query: reportFilterQuerySchema }),
  reportController.getDashboard,
);
router.get(
  '/monthly',
  requirePermissions(PERMISSION_CODES.REPORTS_READ),
  validate({ query: reportFilterQuerySchema }),
  reportController.getMonthlyReport,
);
router.get(
  '/category',
  requirePermissions(PERMISSION_CODES.REPORTS_READ),
  validate({ query: reportFilterQuerySchema }),
  reportController.getCategoryReport,
);
router.get(
  '/member',
  requirePermissions(PERMISSION_CODES.REPORTS_READ),
  validate({ query: reportFilterQuerySchema }),
  reportController.getMemberReport,
);
router.get(
  '/payment-source',
  requirePermissions(PERMISSION_CODES.REPORTS_READ),
  validate({ query: reportFilterQuerySchema }),
  reportController.getPaymentSourceReport,
);
router.get(
  '/debt',
  requirePermissions(PERMISSION_CODES.REPORTS_READ),
  reportController.getDebtReport,
);
router.get(
  '/passbook',
  requirePermissions(PERMISSION_CODES.REPORTS_READ),
  validate({ query: reportFilterQuerySchema }),
  reportController.getPassbook,
);
router.get(
  '/export',
  requirePermissions(PERMISSION_CODES.REPORTS_READ),
  validate({ query: exportReportQuerySchema }),
  reportController.exportReport,
);

export default router;
