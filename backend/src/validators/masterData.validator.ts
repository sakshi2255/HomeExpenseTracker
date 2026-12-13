import { z } from 'zod';
import { CategoryScope, PaymentType } from '@prisma/client';
import { nullablePositiveIntId } from './common.validator';

const fieldDefinitionSchema = z.object({
  key: z.string().min(1).max(60),
  label: z.string().min(1).max(80),
  type: z.enum(['text', 'number', 'phone', 'date']).default('text'),
  required: z.boolean().optional(),
  placeholder: z.string().max(100).optional(),
});

export const createCategorySchema = z.object({
  parentId: nullablePositiveIntId(),
  name: z.string().min(1).max(80),
  nameGu: z.string().max(120).optional().nullable(),
  scope: z.nativeEnum(CategoryScope).default(CategoryScope.HOME),
  icon: z.string().min(1).max(50).default('receipt'),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#0D9488'),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  fieldSchema: z.array(fieldDefinitionSchema).optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export const updateCategoryStatusSchema = z.object({
  isActive: z.boolean().optional(),
  isArchived: z.boolean().optional(),
});

export const createPaymentSourceSchema = z.object({
  ownerId: nullablePositiveIntId(),
  nickname: z.string().min(2).max(80),
  provider: z.string().min(2).max(80),
  type: z.nativeEnum(PaymentType),
  lastFourDigits: z
    .string()
    .regex(/^\d{4}$/, 'Last four digits must be exactly 4 numeric digits')
    .optional()
    .nullable(),
  currentBalance: z.coerce.number().min(0).max(999999999).default(0),
  isShared: z.boolean().default(false),
});

export const updatePaymentSourceSchema = createPaymentSourceSchema.partial().extend({
  isActive: z.boolean().optional(),
});
