export type RoleCode = 'SUPER_ADMIN' | 'ADMIN' | 'FAMILY_MEMBER';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'LOCKED';
export type EntryMode = 'SELF' | 'ASSISTED';
export type CategoryScope = 'HOME' | 'PERSONAL' | 'BOTH';
export type PaymentMethod = 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'DEBIT_CARD' | 'CREDIT_CARD' | 'OTHER';
export type PaymentType = 'CASH' | 'UPI' | 'BANK_ACCOUNT' | 'DEBIT_CARD' | 'CREDIT_CARD' | 'OTHER';
export type DebtType = 'LENT' | 'BORROWED';
export type DebtStatus = 'ACTIVE' | 'PARTIALLY_PAID' | 'COMPLETED' | 'OVERDUE' | 'CANCELLED';

export interface RegisteredHousehold {
  id: number;
  name: string;
  currency: string;
  memberCount: number;
}

export interface MemberProfileCard {
  id: number;
  householdId: number;
  householdName?: string;
  fullName: string;
  displayName: string;
  profileImageUrl: string | null;
  avatarColor: string;
  status: UserStatus;
  preferredLanguage: 'en' | 'gu';
  roleCode: RoleCode;
  roleName: string;
  hasPin: boolean;
  pinLength: number;
  pinResetRequired: boolean;
  lastLoginAt: string | null;
}

export interface HouseholdSettings {
  householdName?: string;
  currency?: string;
  adminCanViewPersonalExpenses: boolean;
  membersCanViewHouseholdCash: boolean;
  enableIndividualCashWallets: boolean;
  requireReceiptAboveAmount: number | null;
  monthlyBudgetLimit: number | null;
  submissionReminderDay: number;
  defaultLanguage: 'en' | 'gu';
}

export interface AuthenticatedUser {
  id: number;
  householdId: number;
  householdName: string;
  currency: string;
  fullName: string;
  displayName: string;
  email: string | null;
  avatarColor: string;
  profileImageUrl: string | null;
  preferredLanguage: 'en' | 'gu';
  role: RoleCode;
  permissions: string[];
  entryMode: EntryMode;
  accountOwnerId: number;
  householdSettings?: HouseholdSettings | null;
}

export interface CategoryFieldDefinition {
  key: string;
  label: string;
  type: 'text' | 'number' | 'phone' | 'date';
  required?: boolean;
  placeholder?: string;
}

export interface ExpenseCategory {
  id: number;
  parentId?: number | null;
  parent?: { id: number; name: string } | null;
  name: string;
  nameGu: string | null;
  scope: CategoryScope;
  icon: string;
  color: string;
  sortOrder: number;
  fieldSchema?: CategoryFieldDefinition[] | null;
  isSystem: boolean;
  isActive: boolean;
  isArchived: boolean;
}

export interface PaymentSource {
  id: number;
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

export interface SalaryRecord {
  id: number;
  householdId: number;
  userId: number;
  paymentSourceId: number;
  title: string;
  amount: number;
  creditDay: number | null;
  notes: string | null;
  lastCreditedAt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  paymentSource: {
    id: number;
    nickname: string;
    provider: string;
    type: PaymentType;
    lastFourDigits: string | null;
    currentBalance: number;
    isActive: boolean;
  };
}

export interface SalaryCreditRecord {
  id: number;
  salaryId: number | null;
  userId: number;
  actualOperatorId: number;
  paymentSourceId: number;
  title: string;
  amount: number;
  creditedDate: string;
  notes: string | null;
  createdAt: string;
  paymentSource: {
    id: number;
    nickname: string;
    provider: string;
    type: PaymentType;
  };
  actualOperator?: { id: number; displayName: string };
}

export interface ExpenseRecord {
  id: number;
  categoryId: number;
  categoryName: string;
  categoryNameGu: string | null;
  categoryIcon: string;
  categoryColor: string;
  subcategoryId?: number | null;
  subcategoryName?: string | null;
  subcategoryNameGu?: string | null;
  paymentSourceId: number | null;
  paymentSourceName: string | null;
  paymentMethod: PaymentMethod;
  amount: number;
  description: string;
  notes: string | null;
  customFields?: Record<string, string | number | boolean | null> | null;
  expenseDate: string;
  isPrivate?: boolean;
  accountOwnerId: number;
  accountOwnerName: string;
  actualOperatorId: number;
  actualOperatorName: string;
  entryMode: EntryMode;
  createdAt: string;
}

export interface DebtRecord {
  id: number;
  type: DebtType;
  counterpartyName: string;
  counterpartyContact: string | null;
  originalAmount: number;
  outstandingAmount: number;
  interestRate: number | null;
  repaymentTerms: string | null;
  purpose: string;
  debtDate: string;
  expectedRepaymentDate: string | null;
  paymentMethod: PaymentMethod;
  paymentSourceId: number | null;
  notes: string | null;
  status: DebtStatus;
  effectiveStatus: DebtStatus;
  totalRepaidPrincipal?: number;
  repaymentCount?: number;
  repayments?: DebtRepaymentRecord[];
}

export interface DebtRepaymentRecord {
  id: number;
  debtId: number;
  principalAmount: number;
  interestAmount: number;
  totalAmount: number;
  repaymentDate: string;
  paymentMethod: PaymentMethod;
  notes: string | null;
  accountOwner?: { displayName: string };
  actualOperator?: { displayName: string };
}

export interface CashWallet {
  id: number;
  name: string;
  walletType: 'SHARED_HOUSEHOLD' | 'INDIVIDUAL';
  openingBalance: number;
  currentBalance: number;
  owner?: { id: number; displayName: string } | null;
}

export interface CashTransaction {
  id: number;
  walletId: number;
  type: string;
  amount: number;
  signedAmount: number;
  balanceAfter: number;
  description: string;
  transactionDate: string;
  wallet?: { name: string };
  accountOwner?: { displayName: string };
  actualOperator?: { displayName: string };
}

export interface ActivityLogRecord {
  id: number;
  actionType: string;
  module: string;
  affectedRecordId: string | null;
  previousValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  status: 'SUCCESS' | 'FAILURE';
  createdAt: string;
  actor?: { id: number; displayName: string; fullName?: string } | null;
  accountOwner?: { id: number; displayName: string; fullName?: string } | null;
  household?: { id: number; name: string } | null;
}
