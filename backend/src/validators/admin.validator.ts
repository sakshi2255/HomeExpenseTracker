import { z } from 'zod';
import { SubmissionStatus } from '@prisma/client';
import { optionalPositiveIntId } from './common.validator';

export const reportFilterQuerySchema = z.object({
  preset: z.enum(['today', 'this_week', 'this_month', 'previous_month', 'this_year', 'all', 'custom']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  memberId: optionalPositiveIntId(),
  categoryId: optionalPositiveIntId(),
  paymentSourceId: optionalPositiveIntId(),
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER', 'DEBIT_CARD', 'CREDIT_CARD', 'OTHER']).optional(),
  entryType: z.enum(['ALL', 'HOME_EXPENSE', 'PERSONAL_EXPENSE', 'DEBT', 'DEBT_REPAYMENT', 'CASH_TX', 'TRANSFER', 'SALARY_CREDIT']).optional(),
  minAmount: z.coerce.number().min(0).optional(),
  maxAmount: z.coerce.number().min(0).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  scope: z.enum(['HOME', 'PERSONAL', 'COMBINED']).optional(),
  search: z.string().max(120).optional(),
});

export const exportReportQuerySchema = reportFilterQuerySchema.extend({
  format: z.enum(['pdf', 'xlsx', 'csv']).default('csv'),
  reportType: z
    .enum(['passbook', 'home_expenses', 'personal_expenses', 'category', 'member', 'payment_source', 'debt', 'cash'])
    .default('passbook'),
});

export const confirmSubmissionSchema = z.object({
  year: z.coerce.number().int().min(2020).max(2100),
  month: z.coerce.number().int().min(1).max(12),
  status: z.nativeEnum(SubmissionStatus),
  notes: z.string().max(255).optional().nullable(),
  targetUserId: optionalPositiveIntId(),
});

export const updateHouseholdSettingsSchema = z.object({
  householdName: z.string().min(2).max(120).optional(),
  adminCanViewPersonalExpenses: z.boolean().optional(),
  membersCanViewHouseholdCash: z.boolean().optional(),
  enableIndividualCashWallets: z.boolean().optional(),
  requireReceiptAboveAmount: z.coerce.number().positive().nullable().optional(),
  monthlyBudgetLimit: z.coerce.number().positive().nullable().optional(),
  submissionReminderDay: z.coerce.number().int().min(1).max(28).optional(),
  defaultLanguage: z.enum(['en', 'gu']).optional(),
});

export const updateNotificationPrefsSchema = z.object({
  expenseAlerts: z.boolean().optional(),
  debtDueReminders: z.boolean().optional(),
  monthlySubmissionAlert: z.boolean().optional(),
  assistedAccessAlerts: z.boolean().optional(),
  reminderDayOfMonth: z.coerce.number().int().min(1).max(28).optional(),
});
