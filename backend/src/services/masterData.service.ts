import { CategoryScope, PaymentType, Prisma } from '@prisma/client';
import { prisma } from '../database/prisma';
import { masterDataRepository } from '../repositories/masterData.repository';
import {
  CategoryFieldDefinition,
  provisionDefaultCategoriesForHousehold,
} from '../constants/defaultCategories';
import { auditService } from './audit.service';
import { toDecimal, toMoneyNumber } from '../utils/decimal';
import { ConflictError, NotFoundError, ValidationError } from '../utils/appError';

export class MasterDataService {
  // ---------------- CATEGORIES ----------------
  async listCategories(
    householdId: number,
    opts?: { scope?: CategoryScope; includeInactive?: boolean; includeArchived?: boolean },
  ) {
    const totalCount = await prisma.expenseCategory.count({ where: { householdId } });
    if (totalCount === 0) {
      await prisma.$transaction(
        async (tx) => {
          await provisionDefaultCategoriesForHousehold(tx, householdId);
        },
        { maxWait: 10000, timeout: 25000 },
      );
    }
    return masterDataRepository.listCategories(householdId, opts);
  }

  async createCategory(
    householdId: number,
    actorId: number,
    input: {
      parentId?: number | null;
      name: string;
      nameGu?: string | null;
      scope: CategoryScope;
      icon: string;
      color: string;
      sortOrder: number;
      fieldSchema?: CategoryFieldDefinition[];
    },
  ) {
    if (input.parentId) {
      const parent = await prisma.expenseCategory.findFirst({
        where: { id: input.parentId, householdId },
      });
      if (!parent) throw new NotFoundError('Parent category not found');
    }

    const existing = await prisma.expenseCategory.findFirst({
      where: {
        householdId,
        parentId: input.parentId ?? null,
        name: { equals: input.name.trim(), mode: 'insensitive' },
        scope: input.scope,
      },
    });
    if (existing) {
      throw new ConflictError(`Category "${input.name}" already exists for ${input.scope} scope`);
    }

    return prisma.$transaction(async (tx) => {
      const category = await tx.expenseCategory.create({
        data: {
          householdId,
          parentId: input.parentId ?? null,
          name: input.name.trim(),
          nameGu: input.nameGu?.trim() ?? null,
          scope: input.scope,
          icon: input.icon,
          color: input.color,
          sortOrder: input.sortOrder,
          fieldSchema: (input.fieldSchema ?? []) as unknown as Prisma.InputJsonValue,
        },
      });

      await auditService.log(
        {
          householdId,
          actorId,
          actionType: 'CATEGORY_CREATED',
          module: 'CATEGORIES',
          affectedRecordId: category.id,
          newValues: category,
        },
        tx,
      );

      return category;
    });
  }

  async updateCategory(
    householdId: number,
    actorId: number,
    categoryId: number,
    input: Partial<{
      parentId: number | null;
      name: string;
      nameGu: string | null;
      scope: CategoryScope;
      icon: string;
      color: string;
      sortOrder: number;
      fieldSchema: CategoryFieldDefinition[];
    }>,
  ) {
    const existing = await prisma.expenseCategory.findFirst({
      where: { id: categoryId, householdId },
    });
    if (!existing) throw new NotFoundError('Category not found');

    return prisma.$transaction(async (tx) => {
      const { fieldSchema, ...restInput } = input;
      const updateData: Prisma.ExpenseCategoryUncheckedUpdateInput = {
        ...restInput,
        ...(fieldSchema !== undefined
          ? { fieldSchema: fieldSchema as unknown as Prisma.InputJsonValue }
          : {}),
      };
      const updated = await tx.expenseCategory.update({
        where: { id: categoryId },
        data: updateData,
      });

      await auditService.log(
        {
          householdId,
          actorId,
          actionType: 'CATEGORY_UPDATED',
          module: 'CATEGORIES',
          affectedRecordId: categoryId,
          previousValues: existing,
          newValues: updated,
        },
        tx,
      );

      return updated;
    });
  }

  async updateCategoryStatus(
    householdId: number,
    actorId: number,
    categoryId: number,
    input: { isActive?: boolean; isArchived?: boolean },
  ) {
    const existing = await prisma.expenseCategory.findFirst({
      where: { id: categoryId, householdId },
    });
    if (!existing) throw new NotFoundError('Category not found');

    return prisma.$transaction(async (tx) => {
      const updated = await tx.expenseCategory.update({
        where: { id: categoryId },
        data: {
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          ...(input.isArchived !== undefined
            ? { isArchived: input.isArchived, isActive: input.isArchived ? false : existing.isActive }
            : {}),
        },
      });

      await auditService.log(
        {
          householdId,
          actorId,
          actionType: 'CATEGORY_STATUS_CHANGED',
          module: 'CATEGORIES',
          affectedRecordId: categoryId,
          previousValues: { isActive: existing.isActive, isArchived: existing.isArchived },
          newValues: { isActive: updated.isActive, isArchived: updated.isArchived },
        },
        tx,
      );

      return updated;
    });
  }

  async deleteOrArchiveCategory(householdId: number, actorId: number, categoryId: number) {
    const existing = await prisma.expenseCategory.findFirst({
      where: { id: categoryId, householdId },
    });
    if (!existing) throw new NotFoundError('Category not found');

    const usageCount = await masterDataRepository.countCategoryUsage(householdId, categoryId);
    if (usageCount > 0 || existing.isSystem) {
      const archived = await this.updateCategoryStatus(householdId, actorId, categoryId, {
        isArchived: true,
        isActive: false,
      });
      return { action: 'ARCHIVED', category: archived };
    }

    await prisma.$transaction(async (tx) => {
      await tx.expenseCategory.delete({ where: { id: categoryId } });
      await auditService.log(
        {
          householdId,
          actorId,
          actionType: 'CATEGORY_DELETED',
          module: 'CATEGORIES',
          affectedRecordId: categoryId,
          previousValues: existing,
        },
        tx,
      );
    });
    return { action: 'DELETED', categoryId };
  }

  // ---------------- PAYMENT SOURCES ----------------
  async listPaymentSources(householdId: number, includeInactive = false) {
    const rows = await masterDataRepository.listPaymentSources(householdId, includeInactive);
    return rows.map((r) => ({
      ...r,
      currentBalance: toMoneyNumber(r.currentBalance),
      ownerName: r.owner?.displayName ?? null,
    }));
  }

  async createPaymentSource(
    householdId: number,
    actorId: number,
    input: {
      ownerId?: number | null;
      nickname: string;
      provider: string;
      type: PaymentType;
      lastFourDigits?: string | null;
      currentBalance?: number;
      isShared: boolean;
    },
  ) {
    if (input.ownerId) {
      const owner = await prisma.user.findFirst({
        where: { id: input.ownerId, householdId },
      });
      if (!owner) throw new ValidationError('Specified account holder does not belong to this household');
    }

    return prisma.$transaction(async (tx) => {
      const source = await tx.paymentSource.create({
        data: {
          householdId,
          ownerId: input.isShared ? null : input.ownerId ?? actorId,
          nickname: input.nickname.trim(),
          provider: input.provider.trim(),
          type: input.type,
          lastFourDigits: input.lastFourDigits ?? null,
          currentBalance: toDecimal(input.currentBalance ?? 0),
          isShared: input.isShared,
        },
        include: { owner: { select: { id: true, displayName: true } } },
      });

      await auditService.log(
        {
          householdId,
          actorId,
          accountOwnerId: source.ownerId,
          actionType: 'PAYMENT_SOURCE_CREATED',
          module: 'PAYMENT_SOURCES',
          affectedRecordId: source.id,
          newValues: { ...source, currentBalance: toMoneyNumber(source.currentBalance) },
        },
        tx,
      );

      return {
        ...source,
        currentBalance: toMoneyNumber(source.currentBalance),
        ownerName: source.owner?.displayName ?? null,
      };
    });
  }

  async updatePaymentSource(
    householdId: number,
    actorId: number,
    id: number,
    input: Partial<{
      ownerId: number | null;
      nickname: string;
      provider: string;
      type: PaymentType;
      lastFourDigits: string | null;
      currentBalance: number;
      isShared: boolean;
      isActive: boolean;
    }>,
  ) {
    const existing = await prisma.paymentSource.findFirst({
      where: { id, householdId, deletedAt: null },
    });
    if (!existing) throw new NotFoundError('Payment source not found');

    return prisma.$transaction(async (tx) => {
      const { currentBalance, ...rest } = input;
      const updated = await tx.paymentSource.update({
        where: { id },
        data: {
          ...rest,
          ...(currentBalance !== undefined ? { currentBalance: toDecimal(currentBalance) } : {}),
        },
        include: { owner: { select: { id: true, displayName: true } } },
      });

      await auditService.log(
        {
          householdId,
          actorId,
          accountOwnerId: updated.ownerId,
          actionType: 'PAYMENT_SOURCE_UPDATED',
          module: 'PAYMENT_SOURCES',
          affectedRecordId: id,
          previousValues: { ...existing, currentBalance: toMoneyNumber(existing.currentBalance) },
          newValues: { ...updated, currentBalance: toMoneyNumber(updated.currentBalance) },
        },
        tx,
      );

      return {
        ...updated,
        currentBalance: toMoneyNumber(updated.currentBalance),
        ownerName: updated.owner?.displayName ?? null,
      };
    });
  }

  async deletePaymentSource(householdId: number, actorId: number, id: number) {
    const existing = await prisma.paymentSource.findFirst({
      where: { id, householdId, deletedAt: null },
    });
    if (!existing) throw new NotFoundError('Payment source not found');

    return prisma.$transaction(async (tx) => {
      const updated = await tx.paymentSource.update({
        where: { id },
        data: { isActive: false, deletedAt: new Date() },
      });

      await auditService.log(
        {
          householdId,
          actorId,
          accountOwnerId: existing.ownerId,
          actionType: 'PAYMENT_SOURCE_DELETED',
          module: 'PAYMENT_SOURCES',
          affectedRecordId: id,
          previousValues: existing,
        },
        tx,
      );

      return { ...updated, currentBalance: toMoneyNumber(updated.currentBalance) };
    });
  }
}

export const masterDataService = new MasterDataService();
