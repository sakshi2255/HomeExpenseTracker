import { Router } from 'express';
import { RoleCode } from '@prisma/client';
import * as adminController from '../controllers/admin.controller';
import * as memberController from '../controllers/member.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions, requireRoles } from '../middlewares/rbac.middleware';
import { validate } from '../middlewares/validate.middleware';
import { PERMISSION_CODES } from '../constants/permissions';
import { idParamSchema } from '../validators/member.validator';
import { confirmSubmissionSchema } from '../validators/admin.validator';

const router = Router();
router.use(authenticate);

// Member-accessible monthly submission confirmation (so members can confirm "No expenses"!)
router.get('/submissions', adminController.getSubmissions);
router.post(
  '/submissions/confirm',
  validate({ body: confirmSubmissionSchema }),
  adminController.confirmSubmission,
);

// Admin-only monitoring & audit routes (strictly Project SUPER_ADMIN)
router.get(
  '/dashboard',
  requireRoles(RoleCode.SUPER_ADMIN),
  requirePermissions(PERMISSION_CODES.ADMIN_DASHBOARD),
  adminController.getAdminDashboard,
);
router.get(
  '/activity-logs',
  requireRoles(RoleCode.SUPER_ADMIN),
  requirePermissions(PERMISSION_CODES.ADMIN_AUDIT_LOGS),
  adminController.listActivityLogs,
);
router.get(
  '/activity-logs/:id',
  requireRoles(RoleCode.SUPER_ADMIN),
  requirePermissions(PERMISSION_CODES.ADMIN_AUDIT_LOGS),
  validate({ params: idParamSchema }),
  adminController.getActivityLogDetail,
);
router.get(
  '/members',
  requireRoles(RoleCode.SUPER_ADMIN),
  memberController.listMembers,
);
router.get(
  '/member-activity',
  requireRoles(RoleCode.SUPER_ADMIN),
  adminController.getMemberActivity,
);

export default router;
