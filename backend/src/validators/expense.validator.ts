import { z } from 'zod';
import { PaymentMethod } from '@prisma/client';
import { nullablePositiveIntId, optionalPositiveIntId, positiveIntId } from './common.validator';

export const listExpensesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(120).optional(),
  categoryId: optionalPositiveIntId(),
  subcategoryId: optionalPositiveIntId(),
  paymentSourceId: optionalPositiveIntId(),
  paymentMethod: z.nativeEnum(PaymentMethod).optional(),
  accountOwnerId: optionalPositiveIntId(),
  preset: z.enum(['today', 'this_week', 'this_month', 'previous_month', 'this_year', 'custom']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  sortBy: z.enum(['expenseDate', 'amount', 'createdAt']).default('expenseDate'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

const newCategoryFieldSchema = z.object({
  key: z.string().min(1).max(60),
  label: z.string().min(1).max(80),
  type: z.enum(['text', 'number', 'phone', 'date']).default('text'),
  placeholder: z.string().max(100).optional(),
});

export const createExpenseSchema = z.object({
  categoryId: positiveIntId('Valid category is required'),
  subcategoryId: nullablePositiveIntId(),
  paymentSourceId: nullablePositiveIntId(),
  paymentMethod: z.nativeEnum(PaymentMethod),
  amount: z.coerce.number().positive('Amount must be greater than zero').max(999999999),
  description: z.string().max(255).optional().default(''),
  notes: z.string().max(2000).optional().nullable(),
  customFields: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional(),
  saveNewFieldsToCategory: z.array(newCategoryFieldSchema).optional(),
  expenseDate: z.string().datetime({ message: 'Valid ISO expense date is required' }).or(
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  ),
  isPrivate: z.boolean().optional(),
  walletId: optionalPositiveIntId(),
  idempotencyKey: z.string().max(100).optional(),
});

export const updateExpenseSchema = createExpenseSchema.partial();
