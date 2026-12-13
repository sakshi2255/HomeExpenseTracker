import { z } from 'zod';
import { optionalPositiveIntId, positiveIntId } from './common.validator';

export const passwordLoginSchema = z
  .object({
    userId: optionalPositiveIntId(),
    email: z.string().email().optional(),
    password: z.string().min(6, 'Password is required'),
    deviceInfo: z.string().max(255).optional(),
  })
  .refine((d) => Boolean(d.userId || d.email), {
    message: 'Either userId or email is required',
  });

export const pinLoginSchema = z.object({
  userId: positiveIntId('Valid member ID is required'),
  pin: z.string().regex(/^\d{4}(\d{2})?$/, 'PIN must be 4 or 6 digits'),
  deviceInfo: z.string().max(255).optional(),
});

export const familyLoginSchema = z.object({
  userId: positiveIntId('Valid member ID is required'),
  familyPin: z.string().regex(/^\d{4}$/, '4-digit Family PIN is required'),
  deviceInfo: z.string().max(255).optional(),
});

export const resetFamilyPinSchema = z
  .object({
    currentFamilyPin: z.string().regex(/^\d{4}$/, 'Current Family PIN must be 4 digits').optional(),
    currentPassword: z.string().min(6).optional(),
    newFamilyPin: z.string().regex(/^\d{4}$/, 'New Family PIN must be exactly 4 numeric digits'),
  })
  .refine((d) => Boolean(d.currentFamilyPin || d.currentPassword), {
    message: 'Enter either your current 4-digit Family PIN or your account password',
  });

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(10, 'Refresh token is required'),
});

export const assistedAccessSchema = z.object({
  accountOwnerId: positiveIntId('Valid account owner ID is required'),
  reason: z.string().min(3, 'Please specify why assisted access is needed').max(255),
});

export const resetPinSchema = z.object({
  targetUserId: optionalPositiveIntId(),
  currentPassword: z.string().min(6).optional(),
  newPin: z.string().regex(/^\d{4}(\d{2})?$/, 'PIN must be 4 or 6 digits'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100),
});

export const verifyFamilySchema = z.object({
  familyName: z.string().min(2, 'Family name is required').max(120),
  familyPin: z.string().regex(/^\d{4}$/, 'Family PIN must be 4 digits'),
});

export const registerFamilySchema = z.object({
  householdName: z.string().min(2, 'Family / Household name is required').max(120),
  familyPin: z.string().regex(/^\d{4}$/, 'Shared 4-digit Family PIN is required'),
  currency: z.string().min(3).max(10).default('INR'),
  fullName: z.string().min(2, 'Full name is required').max(120),
  displayName: z.string().min(1, 'Display name is required').max(60),
  email: z.string().email('Valid email address is required'),
  phone: z.string().max(30).optional().nullable(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  pin: z.string().regex(/^\d{4}(\d{2})?$/, 'PIN must be 4 or 6 digits').optional().or(z.literal('')),
  preferredLanguage: z.enum(['en', 'gu']).default('en'),
  avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#0D9488'),
  deviceInfo: z.string().max(255).optional(),
});

export const registerMemberSchema = z
  .object({
    householdId: optionalPositiveIntId(),
    familyName: z.string().min(2).max(120).optional(),
    familyPin: z.string().regex(/^\d{4}$/, '4-digit Family PIN is required'),
    fullName: z.string().min(2, 'Full name is required').max(120),
    displayName: z.string().min(1, 'Display name is required').max(60),
    email: z.string().email('Valid email address is required'),
    phone: z.string().max(30).optional().nullable(),
    password: z.string().min(8, 'Password must be at least 8 characters').max(100),
    pin: z.string().regex(/^\d{4}(\d{2})?$/, 'PIN must be 4 or 6 digits').optional().or(z.literal('')),
    preferredLanguage: z.enum(['en', 'gu']).default('en'),
    avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#0284C7'),
    deviceInfo: z.string().max(255).optional(),
  })
  .refine((d) => Boolean(d.householdId || d.familyName), {
    message: 'Please provide either familyName or householdId',
  });
