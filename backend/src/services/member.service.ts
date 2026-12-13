import { RoleCode, UserStatus } from '@prisma/client';
import { prisma } from '../database/prisma';
import { memberRepository } from '../repositories/member.repository';
import { auditService } from './audit.service';
import { hashSecret } from '../utils/crypto';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../utils/appError';

export class MemberService {
  async listMembers(householdId: number) {
    const users = await memberRepository.listByHousehold(householdId);
    return users.map((u) => ({
      id: u.id,
      householdId: u.householdId,
      fullName: u.fullName,
      displayName: u.displayName,
      email: u.email,
      phone: u.phone,
      avatarColor: u.avatarColor,
      profileImageUrl: u.profileImageUrl,
      roleCode: u.role.code,
      roleName: u.role.name,
      status: u.status,
      preferredLanguage: u.preferredLanguage,
      defaultPaymentSourceId: u.defaultPaymentSourceId,
      defaultPaymentSource: u.defaultPaymentSource,
      hasPin: Boolean(u.credentials?.pinHash),
      pinLength: u.credentials?.pinLength ?? 4,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
    }));
  }

  async getMemberById(householdId: number, id: number) {
    const u = await memberRepository.findById(householdId, id);
    if (!u) throw new NotFoundError('Family member not found');

    return {
      id: u.id,
      householdId: u.householdId,
      fullName: u.fullName,
      displayName: u.displayName,
      email: u.email,
      phone: u.phone,
      avatarColor: u.avatarColor,
      profileImageUrl: u.profileImageUrl,
      roleCode: u.role.code,
      roleName: u.role.name,
      status: u.status,
      preferredLanguage: u.preferredLanguage,
      defaultPaymentSourceId: u.defaultPaymentSourceId,
      defaultPaymentSource: u.defaultPaymentSource,
      hasPin: Boolean(u.credentials?.pinHash),
      pinLength: u.credentials?.pinLength ?? 4,
      pinResetRequired: u.credentials?.pinResetRequired ?? false,
      rolePermissions: u.role.rolePermissions.map((rp) => rp.permission.code),
      userPermissions: u.userPermissions.map((up) => ({
        code: up.permission.code,
        granted: up.granted,
      })),
      assistedGrantsForThisOwner: u.assistedAsOwner,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
    };
  }

  async createMember(
    householdId: number,
    actorId: number,
    actorRole: RoleCode,
    input: {
      fullName: string;
      displayName: string;
      email?: string | null;
      phone?: string | null;
      roleCode: RoleCode;
      password: string;
      pin?: string;
      avatarColor: string;
      preferredLanguage: string;
      defaultPaymentSourceId?: number | null;
    },
  ) {
    if (input.roleCode === RoleCode.SUPER_ADMIN && actorRole !== RoleCode.SUPER_ADMIN) {
      throw new ForbiddenError('Only a Super Admin can create another Super Admin');
    }
    const assignedRoleCode =
      actorRole === RoleCode.SUPER_ADMIN ? input.roleCode : RoleCode.FAMILY_MEMBER;

    if (input.email) {
      const existing = await prisma.user.findUnique({ where: { email: input.email } });
      if (existing) throw new ConflictError('Email address is already registered');
    }

    const role = await prisma.role.findUnique({ where: { code: assignedRoleCode } });
    if (!role) throw new ValidationError('Invalid role code');

    const passwordHash = await hashSecret(input.password);
    const pinHash = input.pin ? await hashSecret(input.pin) : null;

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          householdId,
          roleId: role.id,
          fullName: input.fullName,
          displayName: input.displayName,
          email: input.email ?? null,
          phone: input.phone ?? null,
          avatarColor: input.avatarColor,
          preferredLanguage: input.preferredLanguage,
          defaultPaymentSourceId: input.defaultPaymentSourceId ?? null,
          credentials: {
            create: {
              passwordHash,
              pinHash,
              pinLength: input.pin ? input.pin.length : 4,
              lastPasswordChangeAt: new Date(),
              ...(pinHash ? { lastPinChangeAt: new Date() } : {}),
            },
          },
          notificationPreference: {
            create: { householdId },
          },
        },
        include: { role: true },
      });

      await auditService.log(
        {
          householdId,
          actorId,
          accountOwnerId: user.id,
          actionType: 'MEMBER_CREATED',
          module: 'MEMBERS',
          affectedRecordId: user.id,
          newValues: {
            fullName: user.fullName,
            displayName: user.displayName,
            roleCode: user.role.code,
          },
        },
        tx,
      );

      return user;
    });

    return this.getMemberById(householdId, created.id);
  }

  async updateMember(
    householdId: number,
    actorId: number,
    actorRole: RoleCode,
    targetId: number,
    input: {
      fullName?: string;
      displayName?: string;
      email?: string | null;
      phone?: string | null;
      roleCode?: RoleCode;
      avatarColor?: string;
      preferredLanguage?: string;
      defaultPaymentSourceId?: number | null;
    },
  ) {
    const existing = await prisma.user.findFirst({
      where: { id: targetId, householdId },
      include: { role: true },
    });
    if (!existing) throw new NotFoundError('Family member not found');

    let nextRoleId = existing.roleId;
    if (input.roleCode && input.roleCode !== existing.role.code) {
      if (
        (input.roleCode === RoleCode.SUPER_ADMIN || existing.role.code === RoleCode.SUPER_ADMIN) &&
        actorRole !== RoleCode.SUPER_ADMIN
      ) {
        throw new ForbiddenError('Only Super Admin can change Super Admin roles');
      }
      const nextRole = await prisma.role.findUnique({ where: { code: input.roleCode } });
      if (!nextRole) throw new ValidationError('Invalid role');
      nextRoleId = nextRole.id;
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: targetId },
        data: {
          ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
          ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
          ...(input.email !== undefined ? { email: input.email } : {}),
          ...(input.phone !== undefined ? { phone: input.phone } : {}),
          ...(input.avatarColor !== undefined ? { avatarColor: input.avatarColor } : {}),
          ...(input.preferredLanguage !== undefined ? { preferredLanguage: input.preferredLanguage } : {}),
          ...(input.defaultPaymentSourceId !== undefined
            ? { defaultPaymentSourceId: input.defaultPaymentSourceId }
            : {}),
          roleId: nextRoleId,
        },
      });

      await auditService.log(
        {
          householdId,
          actorId,
          accountOwnerId: targetId,
          actionType: 'MEMBER_UPDATED',
          module: 'MEMBERS',
          affectedRecordId: targetId,
          previousValues: {
            fullName: existing.fullName,
            displayName: existing.displayName,
            roleCode: existing.role.code,
          },
          newValues: input,
        },
        tx,
      );
    });

    return this.getMemberById(householdId, targetId);
  }

  async updateMemberStatus(
    householdId: number,
    actorId: number,
    targetId: number,
    status: UserStatus,
  ) {
    if (targetId === actorId && status !== UserStatus.ACTIVE) {
      throw new ValidationError('You cannot deactivate your own active administrator account');
    }

    const existing = await prisma.user.findFirst({ where: { id: targetId, householdId } });
    if (!existing) throw new NotFoundError('Family member not found');

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: targetId },
        data: { status },
      });

      if (status === UserStatus.ACTIVE) {
        await tx.userCredential.updateMany({
          where: { userId: targetId },
          data: { failedAttempts: 0, lockedUntil: null },
        });
      } else {
        await tx.loginSession.updateMany({
          where: { userId: targetId, isActive: true },
          data: { isActive: false, revokedAt: new Date() },
        });
      }

      await auditService.log(
        {
          householdId,
          actorId,
          accountOwnerId: targetId,
          actionType: status === UserStatus.ACTIVE ? 'MEMBER_ACTIVATED' : 'MEMBER_DEACTIVATED',
          module: 'MEMBERS',
          affectedRecordId: targetId,
          previousValues: { status: existing.status },
          newValues: { status },
        },
        tx,
      );
    });

    return this.getMemberById(householdId, targetId);
  }

  async updateMemberPermissions(
    householdId: number,
    actorId: number,
    targetId: number,
    permissions: Array<{ code: string; granted: boolean }>,
  ) {
    const existing = await prisma.user.findFirst({ where: { id: targetId, householdId } });
    if (!existing) throw new NotFoundError('Family member not found');

    const allPerms = await prisma.permission.findMany({
      where: { code: { in: permissions.map((p) => p.code) } },
    });
    const permMap = new Map(allPerms.map((p) => [p.code, p.id]));

    await prisma.$transaction(async (tx) => {
      for (const item of permissions) {
        const permId = permMap.get(item.code);
        if (!permId) continue;
        await tx.userPermission.upsert({
          where: { userId_permissionId: { userId: targetId, permissionId: permId } },
          update: { granted: item.granted },
          create: { userId: targetId, permissionId: permId, granted: item.granted },
        });
      }

      await auditService.log(
        {
          householdId,
          actorId,
          accountOwnerId: targetId,
          actionType: 'MEMBER_PERMISSIONS_UPDATED',
          module: 'MEMBERS',
          affectedRecordId: targetId,
          newValues: { permissions },
        },
        tx,
      );
    });

    return this.getMemberById(householdId, targetId);
  }

  async upsertAssistedAccessGrant(
    householdId: number,
    actorId: number,
    ownerId: number,
    input: {
      granteeId: number;
      isActive: boolean;
      canAddHomeExpense: boolean;
      canAddPersonalExpense: boolean;
      canAddCashTransaction: boolean;
      canAddDebt: boolean;
      expiresAt?: string | null;
    },
  ) {
    if (input.granteeId === ownerId) {
      throw new ValidationError('Grantee and account owner cannot be the same member');
    }

    const [owner, grantee] = await Promise.all([
      prisma.user.findFirst({ where: { id: ownerId, householdId } }),
      prisma.user.findFirst({ where: { id: input.granteeId, householdId } }),
    ]);
    if (!owner || !grantee) throw new NotFoundError('Owner or grantee member not found');

    const grant = await prisma.$transaction(async (tx) => {
      const saved = await tx.assistedAccessPermission.upsert({
        where: {
          householdId_granteeId_ownerId: {
            householdId,
            granteeId: input.granteeId,
            ownerId,
          },
        },
        update: {
          grantorId: actorId,
          isActive: input.isActive,
          canAddHomeExpense: input.canAddHomeExpense,
          canAddPersonalExpense: input.canAddPersonalExpense,
          canAddCashTransaction: input.canAddCashTransaction,
          canAddDebt: input.canAddDebt,
          expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        },
        create: {
          householdId,
          grantorId: actorId,
          granteeId: input.granteeId,
          ownerId,
          isActive: input.isActive,
          canAddHomeExpense: input.canAddHomeExpense,
          canAddPersonalExpense: input.canAddPersonalExpense,
          canAddCashTransaction: input.canAddCashTransaction,
          canAddDebt: input.canAddDebt,
          expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        },
      });

      await auditService.log(
        {
          householdId,
          actorId,
          accountOwnerId: ownerId,
          actionType: input.isActive ? 'ASSISTED_ACCESS_GRANTED' : 'ASSISTED_ACCESS_REVOKED',
          module: 'MEMBERS',
          affectedRecordId: saved.id,
          newValues: { granteeId: input.granteeId, ownerId, isActive: input.isActive },
        },
        tx,
      );

      return saved;
    });

    return grant;
  }

  async listAssistedGrants(householdId: number, userId?: number) {
    return memberRepository.listAssistedGrants(householdId, userId);
  }

  async updateOwnProfile(
    householdId: number,
    userId: number,
    input: {
      displayName?: string;
      phone?: string | null;
      avatarColor?: string;
      preferredLanguage?: string;
      defaultPaymentSourceId?: number | null;
    },
  ) {
    await prisma.user.updateMany({
      where: { id: userId, householdId },
      data: input,
    });
    return this.getMemberById(householdId, userId);
  }
}

export const memberService = new MemberService();
