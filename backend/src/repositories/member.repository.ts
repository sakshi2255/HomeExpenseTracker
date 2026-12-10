import { prisma } from '../database/prisma';

export class MemberRepository {
  async listByHousehold(householdId: number) {
    return prisma.user.findMany({
      where: { householdId },
      orderBy: { createdAt: 'asc' },
      include: {
        role: true,
        defaultPaymentSource: true,
        credentials: {
          select: { pinHash: true, pinLength: true, pinResetRequired: true, lockedUntil: true },
        },
        userPermissions: { include: { permission: true } },
      },
    });
  }

  async findById(householdId: number, id: number) {
    return prisma.user.findFirst({
      where: { id, householdId },
      include: {
        role: { include: { rolePermissions: { include: { permission: true } } } },
        defaultPaymentSource: true,
        credentials: {
          select: { pinHash: true, pinLength: true, pinResetRequired: true, lockedUntil: true },
        },
        userPermissions: { include: { permission: true } },
        assistedAsOwner: {
          include: {
            grantee: { select: { id: true, displayName: true, fullName: true, avatarColor: true } },
          },
        },
      },
    });
  }

  async listAssistedGrants(householdId: number, userId?: number) {
    return prisma.assistedAccessPermission.findMany({
      where: {
        householdId,
        ...(userId ? { OR: [{ ownerId: userId }, { granteeId: userId }] } : {}),
      },
      include: {
        owner: { select: { id: true, displayName: true, fullName: true, avatarColor: true } },
        grantee: { select: { id: true, displayName: true, fullName: true, avatarColor: true } },
        grantor: { select: { id: true, displayName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}

export const memberRepository = new MemberRepository();
