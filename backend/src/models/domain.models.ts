import {
  CategoryScope,
  DebtStatus,
  DebtType,
  EntryMode,
  PaymentMethod,
  PaymentType,
  RoleCode,
  UserStatus,
} from '@prisma/client';
import { toMoneyNumber } from '../utils/decimal';

export interface MemberDto {
  id: number;
  householdId: number;
  fullName: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  avatarColor: string;
  profileImageUrl: string | null;
  roleCode: RoleCode;
  roleName: string;
  status: UserStatus;
  preferredLanguage: string;
  defaultPaymentSourceId: number | null;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export interface CategoryDto {
  id: number;
  householdId: number;
  parentId?: number | null;
  name: string;
  nameGu: string | null;
  scope: CategoryScope;
  icon: string;
  color: string;
  sortOrder: number;
  isSystem: boolean;
  isActive: boolean;
  isArchived: boolean;
}

export interface PaymentSourceDto {
  id: number;
  householdId: number;
  ownerId: number | null;
  ownerName?: string | null;
  nickname: string;
  provider: string;
  type: PaymentType;
  lastFourDigits: string | null;
  currentBalance: number;
  isShared: boolean;
  isActive: boolean;
}

export interface ExpenseDto {
  id: number;
  householdId: number;
  categoryId: number;
  categoryName: string;
  categoryNameGu: string | null;
  categoryIcon: string;
  categoryColor: string;
  subcategoryId: number | null;
  subcategoryName: string | null;
  subcategoryNameGu: string | null;
  paymentSourceId: number | null;
  paymentSourceName: string | null;
  paymentMethod: PaymentMethod;
  amount: number;
  description: string;
  notes: string | null;
  customFields: Record<string, unknown> | null;
  expenseDate: Date;
  isPrivate?: boolean;
  accountOwnerId: number;
  accountOwnerName: string;
  actualOperatorId: number;
  actualOperatorName: string;
  entryMode: EntryMode;
  createdAt: Date;
  updatedAt: Date;
}

export interface DebtDto {
  id: number;
  householdId: number;
  type: DebtType;
  counterpartyName: string;
  counterpartyContact: string | null;
  originalAmount: number;
  outstandingAmount: number;
  interestRate: number | null;
  repaymentTerms: string | null;
  purpose: string;
  debtDate: Date;
  expectedRepaymentDate: Date | null;
  paymentMethod: PaymentMethod;
  paymentSourceId: number | null;
  notes: string | null;
  status: DebtStatus;
  accountOwnerId: number;
  actualOperatorId: number;
  entryMode: EntryMode;
  createdAt: Date;
}

export function mapExpenseToDto(record: {
  id: number;
  householdId: number;
  categoryId: number;
  subcategoryId?: number | null;
  paymentSourceId: number | null;
  paymentMethod: PaymentMethod;
  amount: unknown;
  description: string;
  notes: string | null;
  customFields?: unknown;
  expenseDate: Date;
  isPrivate?: boolean;
  accountOwnerId: number;
  actualOperatorId: number;
  entryMode: EntryMode;
  createdAt: Date;
  updatedAt: Date;
  category: { name: string; nameGu: string | null; icon: string; color: string };
  subcategory?: { name: string; nameGu: string | null } | null;
  paymentSource: { nickname: string } | null;
  accountOwner: { displayName: string };
  actualOperator: { displayName: string };
}): ExpenseDto {
  return {
    id: record.id,
    householdId: record.householdId,
    categoryId: record.categoryId,
    categoryName: record.category.name,
    categoryNameGu: record.category.nameGu,
    categoryIcon: record.category.icon,
    categoryColor: record.category.color,
    subcategoryId: record.subcategoryId ?? null,
    subcategoryName: record.subcategory?.name ?? null,
    subcategoryNameGu: record.subcategory?.nameGu ?? null,
    paymentSourceId: record.paymentSourceId,
    paymentSourceName: record.paymentSource?.nickname ?? null,
    paymentMethod: record.paymentMethod,
    amount: toMoneyNumber(record.amount as string | number),
    description: record.description,
    notes: record.notes,
    customFields: (record.customFields as Record<string, unknown> | null) ?? null,
    expenseDate: record.expenseDate,
    ...(record.isPrivate !== undefined ? { isPrivate: record.isPrivate } : {}),
    accountOwnerId: record.accountOwnerId,
    accountOwnerName: record.accountOwner.displayName,
    actualOperatorId: record.actualOperatorId,
    actualOperatorName: record.actualOperator.displayName,
    entryMode: record.entryMode,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}
