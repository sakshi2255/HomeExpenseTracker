import {
  CashTransactionType,
  CashWalletType,
  CategoryScope,
  EntryMode,
  PaymentMethod,
  Prisma,
  RoleCode,
  SubmissionStatus,
} from '@prisma/client';
import { prisma } from '../database/prisma';
import { expenseInclude, expenseRepository } from '../repositories/expense.repository';
import { mapExpenseToDto } from '../models/domain.models';
import { auditService } from './audit.service';
import { resolveDateRange } from '../utils/dateRange';
import { toDecimal, toMoneyNumber } from '../utils/decimal';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../utils/appError';
import { AuthenticatedContext } from '../types/auth.types';

interface ListExpensesFilter {
  page: number;
  limit: number;
  search?: string;
  categoryId?: number;
  paymentSourceId?: number;
  paymentMethod?: PaymentMethod;
  accountOwnerId?: number;
  preset?: string;
  startDate?: string;
  endDate?: string;
  sortBy: 'expenseDate' | 'amount' | 'createdAt';
  sortOrder: 'asc' | 'desc';
}

interface CreateExpenseInput {
  categoryId: number;
  subcategoryId?: number | null;
  paymentSourceId?: number | null;
  paymentMethod: PaymentMethod;
  amount: number;
  description?: string;
  notes?: string | null;
  customFields?: Record<string, unknown>;
  saveNewFieldsToCategory?: Array<{
    key: string;
    label: string;
    type: 'text' | 'number' | 'phone' | 'date';
    placeholder?: string;
  }>;
  expenseDate: string;
  isPrivate?: boolean;
  walletId?: number;
  idempotencyKey?: string;
}

export class ExpenseService {
  private async appendNewFieldsToCategorySchema(
    tx: Prisma.TransactionClient,
    householdId: number,
    targetCategoryId: number,
    newFields?: Array<{
      key: string;
      label: string;
      type: 'text' | 'number' | 'phone' | 'date';
      placeholder?: string;
    }>,
  ) {
    if (!newFields || newFields.length === 0) return;
    const cat = await tx.expenseCategory.findFirst({
      where: { id: targetCategoryId, householdId },
    });
    if (!cat) return;
    const existing = Array.isArray(cat.fieldSchema)
      ? (cat.fieldSchema as Array<{ key: string; label: string; type: string; placeholder?: string }>)
      : [];
    const existingKeys = new Set(existing.map((f) => f.key));
    const merged = [...existing];
    for (const nf of newFields) {
      if (!existingKeys.has(nf.key)) {
        merged.push(nf);
        existingKeys.add(nf.key);
      }
    }
    await tx.expenseCategory.update({
      where: { id: cat.id },
      data: { fieldSchema: merged as unknown as Prisma.InputJsonValue },
    });
  }
  private async verifyCategory(householdId: number, categoryId: number, requiredScope: CategoryScope) {
    const category = await prisma.expenseCategory.findFirst({
      where: { id: categoryId, householdId },
    });
    if (!category) throw new ValidationError('Selected category does not exist');
    if (!category.isActive || category.isArchived) {
      throw new ValidationError('Archived or inactive categories cannot be used for new transactions');
    }
    if (category.scope !== requiredScope && category.scope !== CategoryScope.BOTH) {
      throw new ValidationError(`Category "${category.name}" is not valid for ${requiredScope} expenses`);
    }
    return category;
  }

  private async verifyPaymentSource(householdId: number, paymentSourceId?: number | null) {
    if (!paymentSourceId) return null;
    const source = await prisma.paymentSource.findFirst({
      where: { id: paymentSourceId, householdId, deletedAt: null, isActive: true },
    });
    if (!source) {
      throw new ValidationError('Selected payment source is invalid or inactive');
    }
    return source;
  }

  private async recordCashDeduction(
    tx: Prisma.TransactionClient,
    params: {
      householdId: number;
      walletId?: number;
      amount: number;
      description: string;
      transactionDate: Date;
      relatedExpenseId: number;
      accountOwnerId: number;
      actualOperatorId: number;
      entryMode: EntryMode;
      type?: CashTransactionType;
      isInflow?: boolean;
    },
  ) {
    const wallet = params.walletId
      ? await tx.cashWallet.findFirst({
          where: { id: params.walletId, householdId: params.householdId, isActive: true },
        })
      : await tx.cashWallet.findFirst({
          where: {
            householdId: params.householdId,
            walletType: CashWalletType.SHARED_HOUSEHOLD,
            isActive: true,
          },
          orderBy: { createdAt: 'asc' },
        });

    if (!wallet) return null;

    const currentBal = new Prisma.Decimal(wallet.currentBalance);
    const delta = params.isInflow
      ? toDecimal(params.amount)
      : toDecimal(params.amount).negated();
    const nextBal = currentBal.plus(delta);

    await tx.cashWallet.update({
      where: { id: wallet.id },
      data: { currentBalance: nextBal },
    });

    return tx.cashTransaction.create({
      data: {
        householdId: params.householdId,
        walletId: wallet.id,
        type: params.type ?? CashTransactionType.EXPENSE,
        amount: toDecimal(params.amount),
        signedAmount: delta,
        balanceAfter: nextBal,
        description: params.description,
        transactionDate: params.transactionDate,
        relatedExpenseId: params.relatedExpenseId,
        accountOwnerId: params.accountOwnerId,
        actualOperatorId: params.actualOperatorId,
        entryMode: params.entryMode,
      },
    });
  }

  private async adjustPaymentSourceBalance(
    tx: Prisma.TransactionClient,
    householdId: number,
    paymentSourceId: number | null | undefined,
    signedDelta: number,
  ) {
    if (!paymentSourceId || signedDelta === 0) return;
    await tx.paymentSource.updateMany({
      where: { id: paymentSourceId, householdId, deletedAt: null },
      data:
        signedDelta >= 0
          ? { currentBalance: { increment: toDecimal(signedDelta) } }
          : { currentBalance: { decrement: toDecimal(Math.abs(signedDelta)) } },
    });
  }

  private async markMonthlySubmissionCompleted(
    tx: Prisma.TransactionClient,
    householdId: number,
    userId: number,
    date: Date,
    updatedById: number,
  ) {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    await tx.monthlySubmission.upsert({
      where: { householdId_userId_year_month: { householdId, userId, year, month } },
      update: { status: SubmissionStatus.COMPLETED, confirmedAt: new Date(), updatedById },
      create: {
        householdId,
        userId,
        year,
        month,
        status: SubmissionStatus.COMPLETED,
        confirmedAt: new Date(),
        updatedById,
      },
    });
  }

  // ============================================================================
  // HOME EXPENSES
  // ============================================================================

  async listHomeExpenses(householdId: number, query: ListExpensesFilter) {
    const dateRange = resolveDateRange(query.preset, query.startDate, query.endDate);
    const where: Prisma.HomeExpenseWhereInput = {
      householdId,
      isDeleted: false,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.paymentSourceId ? { paymentSourceId: query.paymentSourceId } : {}),
      ...(query.paymentMethod ? { paymentMethod: query.paymentMethod } : {}),
      ...(query.accountOwnerId ? { accountOwnerId: query.accountOwnerId } : {}),
      ...(dateRange
        ? { expenseDate: { gte: dateRange.startDate, lte: dateRange.endDate } }
        : {}),
      ...(query.search
        ? {
            OR: [
              { description: { contains: query.search, mode: 'insensitive' } },
              { notes: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;
    const { items, total } = await expenseRepository.findHomeExpenses(where, skip, query.limit, {
      [query.sortBy]: query.sortOrder,
    });

    return {
      items: items.map(mapExpenseToDto),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async getHomeExpenseById(householdId: number, id: number) {
    const expense = await expenseRepository.findHomeExpenseById(householdId, id);
    if (!expense) throw new NotFoundError('Home expense not found');
    return {
      ...mapExpenseToDto(expense),
      attachments: expense.attachments,
    };
  }

  async createHomeExpense(auth: AuthenticatedContext, input: CreateExpenseInput) {
    if (input.idempotencyKey) {
      const dup = await prisma.homeExpense.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
      });
      if (dup) throw new ConflictError('Duplicate expense submission detected');
    }

    if (auth.entryMode === EntryMode.ASSISTED) {
      const grant = await prisma.assistedAccessPermission.findFirst({
        where: {
          householdId: auth.householdId,
          granteeId: auth.operatorId,
          ownerId: auth.accountOwnerId,
          isActive: true,
        },
      });
      if (
        grant &&
        !grant.canAddHomeExpense &&
        auth.role !== RoleCode.ADMIN &&
        auth.role !== RoleCode.SUPER_ADMIN
      ) {
        throw new ForbiddenError('Assisted access grant does not permit adding home expenses');
      }
    }

    const cat = await this.verifyCategory(auth.householdId, input.categoryId, CategoryScope.HOME);
    const subcat = input.subcategoryId
      ? await this.verifyCategory(auth.householdId, input.subcategoryId, CategoryScope.HOME)
      : null;
    await this.verifyPaymentSource(auth.householdId, input.paymentSourceId);

    const resolvedDesc =
      input.description?.trim() || (subcat ? `${cat.name} - ${subcat.name}` : cat.name);

    const expenseDate = new Date(input.expenseDate);
    if (Number.isNaN(expenseDate.getTime())) {
      throw new ValidationError('Invalid expense date');
    }

    const created = await prisma.$transaction(async (tx) => {
      await this.appendNewFieldsToCategorySchema(
        tx,
        auth.householdId,
        subcat ? subcat.id : cat.id,
        input.saveNewFieldsToCategory,
      );

      const expense = await tx.homeExpense.create({
        data: {
          householdId: auth.householdId,
          categoryId: input.categoryId,
          subcategoryId: input.subcategoryId ?? null,
          paymentSourceId: input.paymentSourceId ?? null,
          paymentMethod: input.paymentMethod,
          amount: toDecimal(input.amount),
          description: resolvedDesc,
          notes: input.notes?.trim() ?? null,
          customFields: input.customFields
            ? (input.customFields as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          expenseDate,
          accountOwnerId: auth.accountOwnerId,
          actualOperatorId: auth.operatorId,
          entryMode: auth.entryMode,
          idempotencyKey: input.idempotencyKey ?? null,
        },
        include: expenseInclude,
      });

      if (input.paymentSourceId) {
        await this.adjustPaymentSourceBalance(
          tx,
          auth.householdId,
          input.paymentSourceId,
          -input.amount,
        );
      }

      if (input.paymentMethod === PaymentMethod.CASH) {
        await this.recordCashDeduction(tx, {
          householdId: auth.householdId,
          walletId: input.walletId,
          amount: input.amount,
          description: `Home expense: ${resolvedDesc}`,
          transactionDate: expenseDate,
          relatedExpenseId: expense.id,
          accountOwnerId: auth.accountOwnerId,
          actualOperatorId: auth.operatorId,
          entryMode: auth.entryMode,
        });
      }

      await this.adjustPaymentSourceBalance(
        tx,
        auth.householdId,
        input.paymentSourceId,
        -input.amount,
      );

      await this.markMonthlySubmissionCompleted(
        tx,
        auth.householdId,
        auth.accountOwnerId,
        expenseDate,
        auth.operatorId,
      );

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: auth.accountOwnerId,
          actionType: 'HOME_EXPENSE_CREATED',
          module: 'HOME_EXPENSES',
          affectedRecordId: expense.id,
          newValues: {
            amount: input.amount,
            description: expense.description,
            categoryId: expense.categoryId,
            paymentMethod: expense.paymentMethod,
            entryMode: auth.entryMode,
          },
        },
        tx,
      );

      return expense;
    });

    return mapExpenseToDto(created);
  }

  async updateHomeExpense(
    auth: AuthenticatedContext,
    id: number,
    input: Partial<CreateExpenseInput>,
  ) {
    const existing = await expenseRepository.findHomeExpenseById(auth.householdId, id);
    if (!existing) throw new NotFoundError('Home expense not found');

    const isAdmin = auth.role === RoleCode.SUPER_ADMIN || auth.role === RoleCode.ADMIN;
    if (!isAdmin && existing.accountOwnerId !== auth.accountOwnerId && existing.actualOperatorId !== auth.operatorId) {
      throw new ForbiddenError('You can only edit expenses you own or created');
    }

    if (input.categoryId) {
      await this.verifyCategory(auth.householdId, input.categoryId, CategoryScope.HOME);
    }
    if (input.paymentSourceId !== undefined) {
      await this.verifyPaymentSource(auth.householdId, input.paymentSourceId);
    }

    const updated = await prisma.$transaction(async (tx) => {
      await this.appendNewFieldsToCategorySchema(
        tx,
        auth.householdId,
        input.subcategoryId ?? input.categoryId ?? existing.categoryId,
        input.saveNewFieldsToCategory,
      );

      const nextExpense = await tx.homeExpense.update({
        where: { id },
        data: {
          ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
          ...(input.subcategoryId !== undefined ? { subcategoryId: input.subcategoryId } : {}),
          ...(input.paymentSourceId !== undefined ? { paymentSourceId: input.paymentSourceId } : {}),
          ...(input.paymentMethod !== undefined ? { paymentMethod: input.paymentMethod } : {}),
          ...(input.amount !== undefined ? { amount: toDecimal(input.amount) } : {}),
          ...(input.description !== undefined ? { description: input.description.trim() } : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          ...(input.customFields !== undefined
            ? {
                customFields: input.customFields
                  ? (input.customFields as Prisma.InputJsonValue)
                  : Prisma.JsonNull,
              }
            : {}),
          ...(input.expenseDate !== undefined ? { expenseDate: new Date(input.expenseDate) } : {}),
        },
        include: expenseInclude,
      });

      const oldAmt = toMoneyNumber(existing.amount);
      const newAmt = toMoneyNumber(nextExpense.amount);
      if (existing.paymentSourceId && existing.paymentSourceId === nextExpense.paymentSourceId) {
        await this.adjustPaymentSourceBalance(tx, auth.householdId, existing.paymentSourceId, oldAmt - newAmt);
      } else {
        await this.adjustPaymentSourceBalance(tx, auth.householdId, existing.paymentSourceId, oldAmt);
        await this.adjustPaymentSourceBalance(tx, auth.householdId, nextExpense.paymentSourceId, -newAmt);
      }
      if (existing.paymentMethod === PaymentMethod.CASH && nextExpense.paymentMethod === PaymentMethod.CASH && oldAmt !== newAmt) {
        const diff = newAmt - oldAmt;
        await this.recordCashDeduction(tx, {
          householdId: auth.householdId,
          amount: Math.abs(diff),
          description: `Adjustment for edited home expense: ${nextExpense.description}`,
          transactionDate: new Date(),
          relatedExpenseId: id,
          accountOwnerId: existing.accountOwnerId,
          actualOperatorId: auth.operatorId,
          entryMode: auth.entryMode,
          type: CashTransactionType.ADJUSTMENT,
          isInflow: diff < 0,
        });
      }

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: existing.accountOwnerId,
          actionType: 'HOME_EXPENSE_UPDATED',
          module: 'HOME_EXPENSES',
          affectedRecordId: id,
          previousValues: {
            amount: oldAmt,
            description: existing.description,
            categoryId: existing.categoryId,
            paymentMethod: existing.paymentMethod,
          },
          newValues: {
            amount: newAmt,
            description: nextExpense.description,
            categoryId: nextExpense.categoryId,
            paymentMethod: nextExpense.paymentMethod,
          },
        },
        tx,
      );

      return nextExpense;
    });

    return mapExpenseToDto(updated);
  }

  async deleteHomeExpense(auth: AuthenticatedContext, id: number) {
    const existing = await expenseRepository.findHomeExpenseById(auth.householdId, id);
    if (!existing) throw new NotFoundError('Home expense not found');

    const isAdmin = auth.role === RoleCode.SUPER_ADMIN || auth.role === RoleCode.ADMIN;
    if (!isAdmin && existing.accountOwnerId !== auth.accountOwnerId && existing.actualOperatorId !== auth.operatorId) {
      throw new ForbiddenError('You can only delete expenses you own or created');
    }

    await prisma.$transaction(async (tx) => {
      await tx.homeExpense.update({
        where: { id },
        data: { isDeleted: true, deletedAt: new Date(), deletedById: auth.operatorId },
      });

      await this.adjustPaymentSourceBalance(
        tx,
        auth.householdId,
        existing.paymentSourceId,
        toMoneyNumber(existing.amount),
      );

      if (existing.paymentMethod === PaymentMethod.CASH) {
        await this.recordCashDeduction(tx, {
          householdId: auth.householdId,
          amount: toMoneyNumber(existing.amount),
          description: `Reversal for deleted home expense: ${existing.description}`,
          transactionDate: new Date(),
          relatedExpenseId: id,
          accountOwnerId: existing.accountOwnerId,
          actualOperatorId: auth.operatorId,
          entryMode: auth.entryMode,
          type: CashTransactionType.ADJUSTMENT,
          isInflow: true,
        });
      }

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: existing.accountOwnerId,
          actionType: 'HOME_EXPENSE_DELETED',
          module: 'HOME_EXPENSES',
          affectedRecordId: id,
          previousValues: {
            amount: toMoneyNumber(existing.amount),
            description: existing.description,
          },
        },
        tx,
      );
    });

    return { id, deleted: true };
  }

  // ============================================================================
  // PERSONAL EXPENSES (STRICT PRIVACY ISOLATION)
  // ============================================================================

  async listPersonalExpenses(auth: AuthenticatedContext, query: ListExpensesFilter) {
    const settings = await prisma.householdSetting.findUnique({
      where: { householdId: auth.householdId },
    });
    const isAdmin = auth.role === RoleCode.SUPER_ADMIN || auth.role === RoleCode.ADMIN;

    let ownerFilter: Prisma.PersonalExpenseWhereInput = { accountOwnerId: auth.accountOwnerId };

    if (query.accountOwnerId && query.accountOwnerId !== auth.accountOwnerId) {
      if (!isAdmin || !settings?.adminCanViewPersonalExpenses) {
        throw new ForbiddenError(
          'Personal expenses of other family members are private',
          'PERSONAL_EXPENSE_PRIVACY_RESTRICTED',
        );
      }
      ownerFilter = { accountOwnerId: query.accountOwnerId, isPrivate: false };
    }

    const dateRange = resolveDateRange(query.preset, query.startDate, query.endDate);
    const where: Prisma.PersonalExpenseWhereInput = {
      householdId: auth.householdId,
      isDeleted: false,
      ...ownerFilter,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.paymentSourceId ? { paymentSourceId: query.paymentSourceId } : {}),
      ...(query.paymentMethod ? { paymentMethod: query.paymentMethod } : {}),
      ...(dateRange
        ? { expenseDate: { gte: dateRange.startDate, lte: dateRange.endDate } }
        : {}),
      ...(query.search
        ? {
            OR: [
              { description: { contains: query.search, mode: 'insensitive' } },
              { notes: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;
    const { items, total } = await expenseRepository.findPersonalExpenses(where, skip, query.limit, {
      [query.sortBy]: query.sortOrder,
    });

    return {
      items: items.map(mapExpenseToDto),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async getPersonalExpenseById(auth: AuthenticatedContext, id: number) {
    const expense = await expenseRepository.findPersonalExpenseById(auth.householdId, id);
    if (!expense) throw new NotFoundError('Personal expense not found');

    if (expense.accountOwnerId !== auth.accountOwnerId) {
      const settings = await prisma.householdSetting.findUnique({
        where: { householdId: auth.householdId },
      });
      const isAdmin = auth.role === RoleCode.SUPER_ADMIN || auth.role === RoleCode.ADMIN;
      if (!isAdmin || !settings?.adminCanViewPersonalExpenses || expense.isPrivate) {
        throw new ForbiddenError('Access to this personal expense is restricted');
      }
    }

    return { ...mapExpenseToDto(expense), attachments: expense.attachments };
  }

  async createPersonalExpense(auth: AuthenticatedContext, input: CreateExpenseInput) {
    if (input.idempotencyKey) {
      const dup = await prisma.personalExpense.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
      });
      if (dup) throw new ConflictError('Duplicate expense submission detected');
    }

    if (auth.entryMode === EntryMode.ASSISTED) {
      const grant = await prisma.assistedAccessPermission.findFirst({
        where: {
          householdId: auth.householdId,
          granteeId: auth.operatorId,
          ownerId: auth.accountOwnerId,
          isActive: true,
        },
      });
      if (
        grant &&
        !grant.canAddPersonalExpense &&
        auth.role !== RoleCode.ADMIN &&
        auth.role !== RoleCode.SUPER_ADMIN
      ) {
        throw new ForbiddenError('Assisted access grant does not permit adding personal expenses');
      }
    }

    const cat = await this.verifyCategory(auth.householdId, input.categoryId, CategoryScope.PERSONAL);
    const subcat = input.subcategoryId
      ? await this.verifyCategory(auth.householdId, input.subcategoryId, CategoryScope.PERSONAL)
      : null;
    await this.verifyPaymentSource(auth.householdId, input.paymentSourceId);

    const resolvedDesc =
      input.description?.trim() || (subcat ? `${cat.name} - ${subcat.name}` : cat.name);

    const expenseDate = new Date(input.expenseDate);
    if (Number.isNaN(expenseDate.getTime())) {
      throw new ValidationError('Invalid expense date');
    }

    const created = await prisma.$transaction(async (tx) => {
      await this.appendNewFieldsToCategorySchema(
        tx,
        auth.householdId,
        subcat ? subcat.id : cat.id,
        input.saveNewFieldsToCategory,
      );

      const expense = await tx.personalExpense.create({
        data: {
          householdId: auth.householdId,
          categoryId: input.categoryId,
          subcategoryId: input.subcategoryId ?? null,
          paymentSourceId: input.paymentSourceId ?? null,
          paymentMethod: input.paymentMethod,
          amount: toDecimal(input.amount),
          description: resolvedDesc,
          notes: input.notes?.trim() ?? null,
          customFields: input.customFields
            ? (input.customFields as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          expenseDate,
          isPrivate: input.isPrivate ?? true,
          accountOwnerId: auth.accountOwnerId,
          actualOperatorId: auth.operatorId,
          entryMode: auth.entryMode,
          idempotencyKey: input.idempotencyKey ?? null,
        },
        include: expenseInclude,
      });

      await this.adjustPaymentSourceBalance(
        tx,
        auth.householdId,
        input.paymentSourceId,
        -input.amount,
      );

      await this.markMonthlySubmissionCompleted(
        tx,
        auth.householdId,
        auth.accountOwnerId,
        expenseDate,
        auth.operatorId,
      );

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: auth.accountOwnerId,
          actionType: 'PERSONAL_EXPENSE_CREATED',
          module: 'PERSONAL_EXPENSES',
          affectedRecordId: expense.id,
          newValues: {
            amount: input.amount,
            categoryId: expense.categoryId,
            isPrivate: expense.isPrivate,
            entryMode: auth.entryMode,
          },
        },
        tx,
      );

      return expense;
    });

    return mapExpenseToDto(created);
  }

  async updatePersonalExpense(
    auth: AuthenticatedContext,
    id: number,
    input: Partial<CreateExpenseInput>,
  ) {
    const existing = await expenseRepository.findPersonalExpenseById(auth.householdId, id);
    if (!existing) throw new NotFoundError('Personal expense not found');
    if (existing.accountOwnerId !== auth.accountOwnerId) {
      throw new ForbiddenError('You can only modify your own personal expenses');
    }

    if (input.categoryId) {
      await this.verifyCategory(auth.householdId, input.categoryId, CategoryScope.PERSONAL);
    }
    if (input.paymentSourceId !== undefined) {
      await this.verifyPaymentSource(auth.householdId, input.paymentSourceId);
    }

    const updated = await prisma.$transaction(async (tx) => {
      await this.appendNewFieldsToCategorySchema(
        tx,
        auth.householdId,
        input.subcategoryId ?? input.categoryId ?? existing.categoryId,
        input.saveNewFieldsToCategory,
      );

      const nextExpense = await tx.personalExpense.update({
        where: { id },
        data: {
          ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
          ...(input.subcategoryId !== undefined ? { subcategoryId: input.subcategoryId } : {}),
          ...(input.paymentSourceId !== undefined ? { paymentSourceId: input.paymentSourceId } : {}),
          ...(input.paymentMethod !== undefined ? { paymentMethod: input.paymentMethod } : {}),
          ...(input.amount !== undefined ? { amount: toDecimal(input.amount) } : {}),
          ...(input.description !== undefined ? { description: input.description.trim() } : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          ...(input.customFields !== undefined
            ? {
                customFields: input.customFields
                  ? (input.customFields as Prisma.InputJsonValue)
                  : Prisma.JsonNull,
              }
            : {}),
          ...(input.expenseDate !== undefined ? { expenseDate: new Date(input.expenseDate) } : {}),
          ...(input.isPrivate !== undefined ? { isPrivate: input.isPrivate } : {}),
        },
        include: expenseInclude,
      });

      const oldPersonalAmt = toMoneyNumber(existing.amount);
      const newPersonalAmt = toMoneyNumber(nextExpense.amount);
      if (existing.paymentSourceId && existing.paymentSourceId === nextExpense.paymentSourceId) {
        await this.adjustPaymentSourceBalance(
          tx,
          auth.householdId,
          existing.paymentSourceId,
          oldPersonalAmt - newPersonalAmt,
        );
      } else {
        await this.adjustPaymentSourceBalance(tx, auth.householdId, existing.paymentSourceId, oldPersonalAmt);
        await this.adjustPaymentSourceBalance(tx, auth.householdId, nextExpense.paymentSourceId, -newPersonalAmt);
      }

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: existing.accountOwnerId,
          actionType: 'PERSONAL_EXPENSE_UPDATED',
          module: 'PERSONAL_EXPENSES',
          affectedRecordId: id,
          previousValues: { amount: toMoneyNumber(existing.amount) },
          newValues: { amount: toMoneyNumber(nextExpense.amount) },
        },
        tx,
      );

      return nextExpense;
    });

    return mapExpenseToDto(updated);
  }

  async deletePersonalExpense(auth: AuthenticatedContext, id: number) {
    const existing = await expenseRepository.findPersonalExpenseById(auth.householdId, id);
    if (!existing) throw new NotFoundError('Personal expense not found');
    if (existing.accountOwnerId !== auth.accountOwnerId) {
      throw new ForbiddenError('You can only delete your own personal expenses');
    }

    await prisma.$transaction(async (tx) => {
      await tx.personalExpense.update({
        where: { id },
        data: { isDeleted: true, deletedAt: new Date(), deletedById: auth.operatorId },
      });

      await this.adjustPaymentSourceBalance(
        tx,
        auth.householdId,
        existing.paymentSourceId,
        toMoneyNumber(existing.amount),
      );

      await auditService.log(
        {
          householdId: auth.householdId,
          actorId: auth.operatorId,
          accountOwnerId: existing.accountOwnerId,
          actionType: 'PERSONAL_EXPENSE_DELETED',
          module: 'PERSONAL_EXPENSES',
          affectedRecordId: id,
        },
        tx,
      );
    });

    return { id, deleted: true };
  }

  async addAttachment(
    auth: AuthenticatedContext,
    scope: 'HOME' | 'PERSONAL',
    expenseId: number,
    file: Express.Multer.File,
  ) {
    if (scope === 'HOME') {
      const exp = await expenseRepository.findHomeExpenseById(auth.householdId, expenseId);
      if (!exp) throw new NotFoundError('Home expense not found');
    } else {
      const exp = await expenseRepository.findPersonalExpenseById(auth.householdId, expenseId);
      if (!exp) throw new NotFoundError('Personal expense not found');
      if (exp.accountOwnerId !== auth.accountOwnerId) {
        throw new ForbiddenError('Cannot attach receipt to another member’s personal expense');
      }
    }

    return prisma.expenseAttachment.create({
      data: {
        householdId: auth.householdId,
        homeExpenseId: scope === 'HOME' ? expenseId : null,
        personalExpenseId: scope === 'PERSONAL' ? expenseId : null,
        fileName: file.originalname,
        mimeType: file.mimetype,
        fileSize: file.size,
        storagePath: file.filename,
        uploadedById: auth.operatorId,
      },
    });
  }
}

export const expenseService = new ExpenseService();
