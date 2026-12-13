import { EntryMode, PaymentMethod, Prisma, RoleCode } from '@prisma/client';
import { prisma } from '../../src/database/prisma';
import { expenseService } from '../../src/services/expense.service';
import { cashService } from '../../src/services/cash.service';
import { AuthenticatedContext } from '../../src/types/auth.types';

describe('End-to-End Financial & Attribution Workflow Tests', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('attributes assisted home expense to both accountOwnerId and actualOperatorId', async () => {
    const assistedAuth: AuthenticatedContext = {
      operatorId: 1,
      accountOwnerId: 2,
      householdId: 10,
      role: RoleCode.ADMIN,
      permissions: ['home_expenses:write'],
      sessionId: 100,
      entryMode: EntryMode.ASSISTED,
    };

    jest.spyOn(prisma.assistedAccessPermission, 'findFirst').mockResolvedValue({
      id: 5,
      householdId: 10,
      grantorId: 1,
      granteeId: 1,
      ownerId: 2,
      isActive: true,
      canAddHomeExpense: true,
      canAddPersonalExpense: false,
      canAddCashTransaction: true,
      canAddDebt: false,
      expiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    jest.spyOn(prisma.expenseCategory, 'findFirst').mockResolvedValue({
      id: 3,
      householdId: 10,
      parentId: null,
      name: 'Groceries',
      nameGu: 'કરિયાણું',
      scope: 'HOME',
      icon: 'cart',
      color: '#0D9488',
      sortOrder: 1,
      fieldSchema: null,
      isSystem: true,
      isActive: true,
      isArchived: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    let capturedCreateData: Record<string, unknown> | null = null;
    const fakeTx = {
      homeExpense: {
        create: jest.fn().mockImplementation(({ data }) => {
          capturedCreateData = data;
          return Promise.resolve({
            ...data,
            id: 123,
            createdAt: new Date(),
            updatedAt: new Date(),
            category: { name: 'Groceries', nameGu: 'કરિયાણું', icon: 'cart', color: '#0D9488' },
            paymentSource: null,
            accountOwner: { displayName: 'Mom' },
            actualOperator: { displayName: 'Administrator' },
          });
        }),
      },
      monthlySubmission: { upsert: jest.fn().mockResolvedValue({}) },
      activityLog: { create: jest.fn().mockResolvedValue({}) },
    };

    jest.spyOn(prisma, '$transaction').mockImplementation((async (cb: (tx: unknown) => Promise<unknown>) =>
      cb(fakeTx)) as never);

    const dto = await expenseService.createHomeExpense(assistedAuth, {
      categoryId: 3,
      paymentMethod: PaymentMethod.UPI,
      amount: 750,
      description: 'Vegetables and milk',
      expenseDate: '2026-12-10',
    });

    expect(capturedCreateData).not.toBeNull();
    expect(dto.accountOwnerId).toBe(2);
    expect(dto.actualOperatorId).toBe(1);
    expect(dto.entryMode).toBe(EntryMode.ASSISTED);
  });

  it('records bank-to-cash transfer in cash ledger without creating any expense row', async () => {
    const auth: AuthenticatedContext = {
      operatorId: 1,
      accountOwnerId: 1,
      householdId: 10,
      role: RoleCode.FAMILY_MEMBER,
      permissions: ['cash:write'],
      sessionId: 101,
      entryMode: EntryMode.SELF,
    };

    const cashTxCreateMock = jest.fn().mockResolvedValue({});
    const fakeTx = {
      financialTransfer: {
        create: jest.fn().mockResolvedValue({
          id: 9,
          amount: new Prisma.Decimal(5000),
          description: 'ATM Withdrawal',
        }),
      },
      cashTransaction: {
        aggregate: jest.fn().mockResolvedValue({ _sum: { signedAmount: new Prisma.Decimal(10000) } }),
        create: cashTxCreateMock,
      },
      cashWallet: {
        update: jest.fn().mockResolvedValue({}),
      },
      paymentSource: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      activityLog: { create: jest.fn().mockResolvedValue({}) },
    };

    jest.spyOn(prisma, '$transaction').mockImplementation((async (cb: (tx: unknown) => Promise<unknown>) =>
      cb(fakeTx)) as never);

    const result = await cashService.recordTransfer(auth, {
      fromPaymentSourceId: 4,
      toWalletId: 2,
      amount: 5000,
      transferDate: '2026-12-10',
      description: 'ATM Withdrawal',
    });

    expect(result.amount).toBe(5000);
    expect(cashTxCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: 'TRANSFER_IN',
          balanceAfter: new Prisma.Decimal(15000),
        }),
      }),
    );
  });
});
