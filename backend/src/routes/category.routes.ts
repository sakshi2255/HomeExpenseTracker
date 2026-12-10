import { Router } from 'express';
import * as masterDataController from '../controllers/masterData.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requirePermissions } from '../middlewares/rbac.middleware';
import { validate } from '../middlewares/validate.middleware';
import { PERMISSION_CODES } from '../constants/permissions';
import { idParamSchema } from '../validators/member.validator';
import {
  createCategorySchema,
  updateCategorySchema,
  updateCategoryStatusSchema,
} from '../validators/masterData.validator';

const router = Router();
router.use(authenticate);

router.get('/', requirePermissions(PERMISSION_CODES.CATEGORIES_READ), masterDataController.listCategories);
router.post(
  '/',
  requirePermissions(PERMISSION_CODES.CATEGORIES_MANAGE),
  validate({ body: createCategorySchema }),
  masterDataController.createCategory,
);
router.put(
  '/:id',
  requirePermissions(PERMISSION_CODES.CATEGORIES_MANAGE),
  validate({ params: idParamSchema, body: updateCategorySchema }),
  masterDataController.updateCategory,
);
router.patch(
  '/:id/status',
  requirePermissions(PERMISSION_CODES.CATEGORIES_MANAGE),
  validate({ params: idParamSchema, body: updateCategoryStatusSchema }),
  masterDataController.updateCategoryStatus,
);
router.delete(
  '/:id',
  requirePermissions(PERMISSION_CODES.CATEGORIES_MANAGE),
  validate({ params: idParamSchema }),
  masterDataController.deleteCategory,
);

export default router;
