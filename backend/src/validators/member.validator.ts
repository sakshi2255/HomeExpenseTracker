import { z } from 'zod';
import { RoleCode, UserStatus } from '@prisma/client';
import { idParamSchema, nullablePositiveIntId, positiveIntId } from './common.validator';

export { idParamSchema };

export const createMemberSchema = z.object({
  fullName: z.string().min(2).max(120),
  displayName: z.string().min(1).max(60),
  email: z.string().email().optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  roleCode: z.nativeEnum(RoleCode).default(RoleCode.FAMILY_MEMBER),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  pin: z.string().regex(/^\d{4}(\d{2})?$/, 'PIN must be 4 or 6 digits').optional(),
  avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#0D9488'),
  preferredLanguage: z.enum(['en', 'gu']).default('en'),
  defaultPaymentSourceId: nullablePositiveIntId(),
});

export const updateMemberSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  displayName: z.string().min(1).max(60).optional(),
  email: z.string().email().optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  roleCode: z.nativeEnum(RoleCode).optional(),
  avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  preferredLanguage: z.enum(['en', 'gu']).optional(),
  defaultPaymentSourceId: nullablePositiveIntId(),
});

export const updateMemberStatusSchema = z.object({
  status: z.nativeEnum(UserStatus),
});

export const updateMemberPermissionsSchema = z.object({
  permissions: z.array(
    z.object({
      code: z.string().min(1),
      granted: z.boolean(),
    }),
  ),
});

export const assistedGrantSchema = z.object({
  granteeId: positiveIntId('Valid grantee ID is required'),
  isActive: z.boolean().default(true),
  canAddHomeExpense: z.boolean().default(true),
  canAddPersonalExpense: z.boolean().default(false),
  canAddCashTransaction: z.boolean().default(true),
  canAddDebt: z.boolean().default(false),
  expiresAt: z.string().datetime().optional().nullable(),
});

export const updateMyProfileSchema = z.object({
  displayName: z.string().min(1).max(60).optional(),
  phone: z.string().max(30).optional().nullable(),
  avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  preferredLanguage: z.enum(['en', 'gu']).optional(),
  defaultPaymentSourceId: nullablePositiveIntId(),
});
