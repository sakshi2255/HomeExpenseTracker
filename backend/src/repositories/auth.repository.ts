import { RoleCode, UserStatus } from '@prisma/client';
import { prisma } from '../database/prisma';

export class AuthRepository {
  async listRegisteredHouseholds() {
    return prisma.household.findMany({
      where: { isActive: true, familyPinHash: { not: null } },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        name: true,
        currency: true,
        _count: { select: { users: true } },
      },
    });
  }

  async listSelectableProfiles(householdId?: number) {
    if (!householdId) return [];
    return prisma.user.findMany({
      where: {
        householdId,
        household: { isActive: true },
        role: { code: RoleCode.FAMILY_MEMBER },
      },
      orderBy: [{ createdAt: 'asc' }],
      select: {
        id: true,
        householdId: true,
        household: { select: { name: true } },
        fullName: true,
        displayName: true,
        profileImageUrl: true,
        avatarColor: true,
        status: true,
        preferredLanguage: true,
        lastLoginAt: true,
        role: {
          select: { code: true, name: true },
        },
        credentials: {
          select: {
            pinHash: true,
            pinLength: true,
            pinResetRequired: true,
            lockedUntil: true,
          },
        },
      },
    });
  }

  async findUserForAuth(identifier: { userId?: number; email?: string }) {
    return prisma.user.findFirst({
      where: identifier.userId
        ? { id: identifier.userId }
        : { email: { equals: identifier.email, mode: 'insensitive' } },
      include: {
        household: { include: { householdSettings: true } },
        role: {
          include: {
            rolePermissions: { include: { permission: true } },
          },
        },
        userPermissions: { include: { permission: true } },
        credentials: true,
      },
    });
  }

  async findUserByIdWithContext(userId: number) {
    return prisma.user.findUnique({
      where: { id: userId },
      include: {
        household: { include: { householdSettings: true } },
        role: {
          include: {
            rolePermissions: { include: { permission: true } },
          },
        },
        userPermissions: { include: { permission: true } },
        defaultPaymentSource: true,
      },
    });
  }

  async updateLoginSuccess(userId: number) {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { lastLoginAt: new Date() },
      }),
      prisma.userCredential.update({
        where: { userId },
        data: { failedAttempts: 0, lockedUntil: null },
      }),
    ]);
  }

  async recordFailedAttempt(userId: number, maxAttempts: number, lockMinutes: number) {
    const cred = await prisma.userCredential.findUnique({ where: { userId } });
    if (!cred) return;
    const nextAttempts = cred.failedAttempts + 1;
    const shouldLock = nextAttempts >= maxAttempts;
    const lockedUntil = shouldLock ? new Date(Date.now() + lockMinutes * 60 * 1000) : null;

    await prisma.$transaction(async (tx) => {
      await tx.userCredential.update({
        where: { userId },
        data: {
          failedAttempts: nextAttempts,
          lockedUntil,
        },
      });
      if (shouldLock) {
        await tx.user.update({
          where: { id: userId },
          data: { status: UserStatus.LOCKED },
        });
      }
    });
    return { nextAttempts, shouldLock, lockedUntil };
  }

  async createSessionAndRefreshToken(params: {
    householdId: number;
    userId: number;
    authMethod: string;
    deviceInfo?: string;
    ipAddress?: string;
    sessionExpiresAt: Date;
    familyId: string;
    placeholderHash: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const session = await tx.loginSession.create({
        data: {
          householdId: params.householdId,
          userId: params.userId,
          authMethod: params.authMethod,
          deviceInfo: params.deviceInfo ?? null,
          ipAddress: params.ipAddress ?? null,
          expiresAt: params.sessionExpiresAt,
        },
      });

      const tokenRecord = await tx.refreshToken.create({
        data: {
          householdId: params.householdId,
          userId: params.userId,
          tokenHash: params.placeholderHash,
          familyId: params.familyId,
          sessionId: session.id,
          expiresAt: params.sessionExpiresAt,
        },
      });

      return { session, tokenRecord };
    });
  }
}

export const authRepository = new AuthRepository();
