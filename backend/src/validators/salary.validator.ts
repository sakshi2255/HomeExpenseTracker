import { z } from 'zod';
import { positiveIntId } from './common.validator';

export const createSalarySchema = z.object({
  title: z.string().min(2, 'Salary title is required').max(120).default('Monthly Salary'),
  amount: z.coerce.number().positive('Salary amount must be greater than zero').max(999999999),
  paymentSourceId: positiveIntId('Please select a UPI / Bank account'),
  creditDay: z.coerce.number().int().min(1).max(31).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export const updateSalarySchema = createSalarySchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const creditSalarySchema = z.object({
  amount: z.coerce.number().positive('Amount must be greater than zero').max(999999999).optional(),
  paymentSourceId: positiveIntId('Valid UPI / Bank account ID is required').optional(),
  creditedDate: z.string().optional(),
  notes: z.string().max(500).optional().nullable(),
});
