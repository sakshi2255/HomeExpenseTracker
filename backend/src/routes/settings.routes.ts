import { Router } from 'express';
import { RoleCode } from '@prisma/client';
import * as adminController from '../controllers/admin.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/rbac.middleware';
import { validate } from '../middlewares/validate.middleware';
import { updateHouseholdSettingsSchema } from '../validators/admin.validator';

const router = Router();
router.use(authenticate);

router.get('/household', adminController.getHouseholdSettings);
router.put(
  '/household',
  requireRoles(RoleCode.SUPER_ADMIN),
  validate({ body: updateHouseholdSettingsSchema }),
  adminController.updateHouseholdSettings,
);
router.get(
  '/backup',
  requireRoles(RoleCode.SUPER_ADMIN),
  adminController.getBackupSnapshot,
);

export default router;
