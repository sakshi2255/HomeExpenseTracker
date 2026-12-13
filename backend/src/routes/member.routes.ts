import { Router } from 'express';
import { RoleCode } from '@prisma/client';
import * as memberController from '../controllers/member.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions, requireRoles } from '../middlewares/rbac.middleware';
import { validate } from '../middlewares/validate.middleware';
import { PERMISSION_CODES } from '../constants/permissions';
import {
  assistedGrantSchema,
  createMemberSchema,
  updateMemberPermissionsSchema,
  updateMemberSchema,
  updateMemberStatusSchema,
  updateMyProfileSchema,
  idParamSchema,
} from '../validators/member.validator';

const router = Router();
router.use(authenticate);

router.put('/me/profile', validate({ body: updateMyProfileSchema }), memberController.updateMyProfile);
router.get('/assisted-access/all', memberController.listAssistedGrants);

router.get('/', requirePermissions(PERMISSION_CODES.MEMBERS_READ), memberController.listMembers);
router.post(
  '/',
  requirePermissions(PERMISSION_CODES.MEMBERS_MANAGE),
  validate({ body: createMemberSchema }),
  memberController.createMember,
);
router.get(
  '/:id',
  requirePermissions(PERMISSION_CODES.MEMBERS_READ),
  validate({ params: idParamSchema }),
  memberController.getMember,
);
router.put(
  '/:id',
  requirePermissions(PERMISSION_CODES.MEMBERS_MANAGE),
  validate({ params: idParamSchema, body: updateMemberSchema }),
  memberController.updateMember,
);
router.patch(
  '/:id/status',
  requirePermissions(PERMISSION_CODES.MEMBERS_MANAGE),
  validate({ params: idParamSchema, body: updateMemberStatusSchema }),
  memberController.updateMemberStatus,
);
router.put(
  '/:id/permissions',
  requireRoles(RoleCode.SUPER_ADMIN, RoleCode.ADMIN),
  validate({ params: idParamSchema, body: updateMemberPermissionsSchema }),
  memberController.updateMemberPermissions,
);
router.get(
  '/:id/assisted-access',
  validate({ params: idParamSchema }),
  memberController.listAssistedGrants,
);
router.post(
  '/:id/assisted-access',
  requirePermissions(PERMISSION_CODES.MEMBERS_MANAGE),
  validate({ params: idParamSchema, body: assistedGrantSchema }),
  memberController.upsertAssistedGrant,
);

export default router;
