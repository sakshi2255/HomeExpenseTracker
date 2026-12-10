import { z } from 'zod';
import { CashTransactionType, DebtStatus, DebtType, PaymentMethod } from '@prisma/client';
import { nullablePositiveIntId, optionalPositiveIntId } from './common.validator';

export const createDebtSchema = z.object({
  type: z.nativeEnum(DebtType),
  counterpartyName: z.string().min(1, 'Person or lender name is required').max(120),
  counterpartyContact: z.string().max(120).optional().nullable(),
  originalAmount: z.coerce.number().positive('Amount must be positive').max(999999999),
  interestRate: z.coerce.number().min(0).max(100).optional().nullable(),
  repaymentTerms: z.string().max(255).optional().nullable(),
  purpose: z.string().min(1, 'Purpose is required').max(255),
  debtDate: z.string().min(8),
  expectedRepaymentDate: z.string().optional().nullable(),
  paymentMethod: z.nativeEnum(PaymentMethod),
  paymentSourceId: nullablePositiveIntId(),
  notes: z.string().max(2000).optional().nullable(),
});

export const updateDebtSchema = z.object({
  counterpartyName: z.string().min(1).max(120).optional(),
  counterpartyContact: z.string().max(120).optional().nullable(),
  interestRate: z.coerce.number().min(0).max(100).optional().nullable(),
  repaymentTerms: z.string().max(255).optional().nullable(),
  purpose: z.string().min(1).max(255).optional(),
  expectedRepaymentDate: z.string().optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
  status: z.nativeEnum(DebtStatus).optional(),
});

export const createRepaymentSchema = z.object({
  principalAmount: z.coerce.number().positive('Principal repayment must be positive'),
  interestAmount: z.coerce.number().min(0).default(0),
  repaymentDate: z.string().min(8),
  paymentMethod: z.nativeEnum(PaymentMethod),
  paymentSourceId: nullablePositiveIntId(),
  notes: z.string().max(2000).optional().nullable(),
});

export const createCashWalletSchema = z.object({
  name: z.string().min(2).max(100),
  ownerId: nullablePositiveIntId(),
  openingBalance: z.coerce.number().min(0).default(0),
});

export const createCashTransactionSchema = z.object({
  walletId: optionalPositiveIntId(),
  type: z.enum([
    CashTransactionType.OPENING,
    CashTransactionType.ADDITION,
    CashTransactionType.WITHDRAWAL,
    CashTransactionType.ADJUSTMENT,
  ]),
  amount: z.coerce.number().positive('Amount must be positive'),
  direction: z.enum(['IN', 'OUT']).optional(),
  description: z.string().min(1).max(255),
  transactionDate: z.string().min(8),
});

export const createTransferSchema = z.object({
  fromPaymentSourceId: nullablePositiveIntId(),
  toPaymentSourceId: nullablePositiveIntId(),
  fromWalletId: nullablePositiveIntId(),
  toWalletId: nullablePositiveIntId(),
  amount: z.coerce.number().positive('Transfer amount must be positive'),
  transferDate: z.string().min(8),
  description: z.string().min(1).max(255),
});
