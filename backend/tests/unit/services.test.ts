import { EntryMode, PaymentMethod, Prisma, RoleCode } from '@prisma/client';
import { prisma } from '../../src/database/prisma';
import { debtService } from '../../src/services/debt.service';
import { expenseService } from '../../src/services/expense.service';
import { cashService } from '../../src/services/cash.service';
import { ForbiddenError, ValidationError } from '../../src/utils/appError';
import { AuthenticatedContext } from '../../src/types/auth.types';

const memberAuth: AuthenticatedContext = {
  operatorId: 1,
  accountOwnerId: 1,
  householdId: 10,
  role: RoleCode.FAMILY_MEMBER,
  permissions: [
    'home_expenses:read',
    'home_expenses:write',
    'personal_expenses:read',
    'personal_expenses:write',
    'debts:read',
    'debts:write',
    'cash:read',
    'cash:write',
  ],
  sessionId: 100,
  entryMode: EntryMode.SELF,
};

describe('Financial & Privacy Business Logic Unit Tests', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('rejects personal expense access for another member when admin privacy is disabled', async () => {
    jest.spyOn(prisma.householdSetting, 'findUnique').mockResolvedValue({
      id: 1,
      householdId: memberAuth.householdId,
      adminCanViewPersonalExpenses: false,
      membersCanViewHouseholdCash: true,
      enableIndividualCashWallets: false,
      requireReceiptAboveAmount: null,
      monthlyBudgetLimit: null,
      submissionReminderDay: 28,
      defaultLanguage: 'en',
      updatedAt: new Date(),
    });

    await expect(
      expenseService.listPersonalExpenses(memberAuth, {
        page: 1,
        limit: 20,
        accountOwnerId: 2,
        sortBy: 'expenseDate',
        sortOrder: 'desc',
      }),
    ).rejects.toThrow(ForbiddenError);
  });

  it('rejects creating expenses with an archived category', async () => {
    jest.spyOn(prisma.expenseCategory, 'findFirst').mockResolvedValue({
      id: 99,
      householdId: memberAuth.householdId,
      parentId: null,
      name: 'Old Category',
      nameGu: null,
      scope: 'HOME',
      icon: 'receipt',
      color: '#0D9488',
      sortOrder: 1,
      fieldSchema: null,
      isSystem: false,
      isActive: false,
      isArchived: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      expenseService.createHomeExpense(memberAuth, {
        categoryId: 99,
        paymentMethod: PaymentMethod.UPI,
        amount: 500,
        description: 'Milk',
        expenseDate: '2026-12-10',
      }),
    ).rejects.toThrow(ValidationError);
  });

  it('rejects debt repayment exceeding outstanding principal', async () => {
    const fakeTx = {
      debt: {
        findFirst: jest.fn().mockResolvedValue({
          id: 51,
          householdId: memberAuth.householdId,
          originalAmount: new Prisma.Decimal(5000),
          outstandingAmount: new Prisma.Decimal(2000),
          status: 'PARTIALLY_PAID',
          repayments: [{ principalAmount: new Prisma.Decimal(3000) }],
        }),
      },
    };

    jest.spyOn(prisma, '$transaction').mockImplementation((async (cb: (tx: unknown) => Promise<unknown>) =>
      cb(fakeTx)) as never);

    await expect(
      debtService.recordRepayment(memberAuth, 51, {
        principalAmount: 2500,
        interestAmount: 0,
        repaymentDate: '2026-12-10',
        paymentMethod: PaymentMethod.UPI,
      }),
    ).rejects.toThrow(ValidationError);
  });

  it('calculates partial debt repayment and marks status PARTIALLY_PAID or COMPLETED', async () => {
    const updateDebtMock = jest.fn().mockResolvedValue({});
    const createRepaymentMock = jest.fn().mockResolvedValue({
      id: 71,
      debtId: 51,
      principalAmount: new Prisma.Decimal(1500),
      interestAmount: new Prisma.Decimal(0),
      totalAmount: new Prisma.Decimal(1500),
    });
    const logMock = jest.fn().mockResolvedValue({});

    const fakeTx = {
      debt: {
        findFirst: jest.fn().mockResolvedValue({
          id: 51,
          householdId: memberAuth.householdId,
          originalAmount: new Prisma.Decimal(5000),
          outstandingAmount: new Prisma.Decimal(5000),
          status: 'ACTIVE',
          repayments: [],
        }),
        update: updateDebtMock,
      },
      debtRepayment: { create: createRepaymentMock },
      activityLog: { create: logMock },
    };

    jest.spyOn(prisma, '$transaction').mockImplementation((async (cb: (tx: unknown) => Promise<unknown>) =>
      cb(fakeTx)) as never);

    const result = await debtService.recordRepayment(memberAuth, 51, {
      principalAmount: 1500,
      interestAmount: 0,
      repaymentDate: '2026-12-10',
      paymentMethod: PaymentMethod.CASH,
    });

    expect(result.debtSummary.outstandingAmount).toBe(3500);
    expect(result.debtSummary.status).toBe('PARTIALLY_PAID');
    expect(updateDebtMock).toHaveBeenCalled();
  });

  it('rejects cash withdrawal exceeding current wallet balance', async () => {
    const fakeTx = {
      cashWallet: {
        findFirst: jest.fn().mockResolvedValue({
          id: 21,
          householdId: memberAuth.householdId,
          name: 'Household Cash Box',
        }),
      },
      cashTransaction: {
        aggregate: jest.fn().mockResolvedValue({
          _sum: { signedAmount: new Prisma.Decimal(1000) },
        }),
      },
    };

    jest.spyOn(prisma, '$transaction').mockImplementation((async (cb: (tx: unknown) => Promise<unknown>) =>
      cb(fakeTx)) as never);

    await expect(
      cashService.recordTransaction(memberAuth, {
        walletId: 21,
        type: 'WITHDRAWAL',
        amount: 1500,
        description: 'Too much cash out',
        transactionDate: '2026-12-10',
      }),
    ).rejects.toThrow(ValidationError);
  });
});
