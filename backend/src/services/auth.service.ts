import { v4 as uuidv4 } from 'uuid';
import { AuditStatus, EntryMode, RoleCode, UserStatus } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../database/prisma';
import { authRepository } from '../repositories/auth.repository';
import { auditService } from './audit.service';
import {
  hashSecret,
  hashToken,
  parseDurationToMs,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  verifySecret,
} from '../utils/crypto';
import { provisionDefaultCategoriesForHousehold } from '../constants/defaultCategories';
import { ForbiddenError, NotFoundError, UnauthorizedError, ValidationError, ConflictError } from '../utils/appError';

export interface ClientMeta {
  ipAddress?: string;
  userAgent?: string;
  deviceInfo?: string;
}

function buildPermissions(user: NonNullable<Awaited<ReturnType<typeof authRepository.findUserForAuth>>>): string[] {
  const permSet = new Set<string>(user.role.rolePermissions.map((rp) => rp.permission.code));
  for (const up of user.userPermissions) {
    if (up.granted) permSet.add(up.permission.code);
    else permSet.delete(up.permission.code);
  }
  return Array.from(permSet);
}

export class AuthService {
  async getRegisteredHouseholds() {
    const rows = await authRepository.listRegisteredHouseholds();
    return rows.map((h) => ({
      id: h.id,
      name: h.name,
      currency: h.currency,
      memberCount: h._count.users,
    }));
  }

  async getSelectableProfiles(householdId?: number) {
    const users = await authRepository.listSelectableProfiles(householdId);
    return users.map((u) => ({
      id: u.id,
      householdId: u.householdId,
      householdName: u.household.name,
      fullName: u.fullName,
      displayName: u.displayName,
      profileImageUrl: u.profileImageUrl,
      avatarColor: u.avatarColor,
      status: u.status,
      preferredLanguage: u.preferredLanguage,
      roleCode: u.role.code,
      roleName: u.role.name,
      hasPin: Boolean(u.credentials?.pinHash),
      pinLength: u.credentials?.pinLength ?? 4,
      pinResetRequired: u.credentials?.pinResetRequired ?? false,
      lastLoginAt: u.lastLoginAt,
    }));
  }

  async verifyFamilyAccess(familyName: string, familyPin: string) {
    const household = await prisma.household.findFirst({
      where: {
        name: { equals: familyName.trim(), mode: 'insensitive' },
        isActive: true,
        familyPinHash: { not: null },
      },
    });
    if (!household || !household.familyPinHash) {
      throw new UnauthorizedError('Invalid family name or 4-digit family PIN', 'INVALID_FAMILY_CREDENTIALS');
    }

    const pinValid = await verifySecret(familyPin, household.familyPinHash);
    if (!pinValid) {
      throw new UnauthorizedError('Invalid family name or 4-digit family PIN', 'INVALID_FAMILY_CREDENTIALS');
    }

    const members = await this.getSelectableProfiles(household.id);
    return {
      household: {
        id: household.id,
        name: household.name,
        currency: household.currency,
      },
      members,
    };
  }

  async registerFamily(
    input: {
      householdName: string;
      familyPin: string;
      currency: string;
      fullName: string;
      displayName: string;
      email: string;
      phone?: string | null;
      password: string;
      pin?: string;
      preferredLanguage: 'en' | 'gu';
      avatarColor: string;
    },
    meta: ClientMeta,
  ) {
    const existingHousehold = await prisma.household.findFirst({
      where: { name: { equals: input.householdName.trim(), mode: 'insensitive' } },
    });
    if (existingHousehold) {
      throw new ConflictError('A family with this name is already registered');
    }

    const existingEmail = await prisma.user.findUnique({ where: { email: input.email.trim().toLowerCase() } });
    if (existingEmail) {
      throw new ConflictError('An account with this email already exists');
    }

    // Family creators are FAMILY_MEMBERs; Admin rights belong strictly to the project SUPER_ADMIN.
    const memberRole = await prisma.role.findUnique({ where: { code: RoleCode.FAMILY_MEMBER } });
    if (!memberRole) {
      throw new ValidationError('System roles are not initialized. Run database seed first.');
    }

    const cleanPin = input.pin?.trim() || undefined;
    const familyPinHash = await hashSecret(input.familyPin);
    const passwordHash = await hashSecret(input.password);
    const pinHash = cleanPin ? await hashSecret(cleanPin) : null;

    const createdUser = await prisma.$transaction(async (tx) => {
      const household = await tx.household.create({
        data: {
          name: input.householdName.trim(),
          familyPinHash,
          currency: input.currency,
          timezone: 'Asia/Kolkata',
          householdSettings: {
            create: {
              adminCanViewPersonalExpenses: false,
              membersCanViewHouseholdCash: true,
              enableIndividualCashWallets: false,
              submissionReminderDay: 28,
              defaultLanguage: input.preferredLanguage,
            },
          },
        },
      });

      await provisionDefaultCategoriesForHousehold(tx, household.id);

      const user = await tx.user.create({
        data: {
          householdId: household.id,
          roleId: memberRole.id,
          fullName: input.fullName.trim(),
          displayName: input.displayName.trim(),
          email: input.email.trim().toLowerCase(),
          phone: input.phone?.trim() || null,
          avatarColor: input.avatarColor,
          preferredLanguage: input.preferredLanguage,
          lastLoginAt: new Date(),
          credentials: {
            create: {
              passwordHash,
              pinHash,
              pinLength: cleanPin ? cleanPin.length : 4,
              lastPasswordChangeAt: new Date(),
              ...(pinHash ? { lastPinChangeAt: new Date() } : {}),
            },
          },
          notificationPreference: {
            create: { householdId: household.id },
          },
        },
      });

      await auditService.log(
        {
          householdId: household.id,
          actorId: user.id,
          accountOwnerId: user.id,
          actionType: 'FAMILY_REGISTERED',
          module: 'AUTH',
          affectedRecordId: household.id,
          newValues: { householdName: household.name, memberEmail: user.email },
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return user;
    }, { maxWait: 10000, timeout: 25000 });

    const authUser = await authRepository.findUserForAuth({ userId: createdUser.id });
    if (!authUser) throw new NotFoundError('Registered user not found');
    return this.issueSessionTokens(authUser, 'REGISTER_FAMILY', meta);
  }

  async registerMember(
    input: {
      householdId?: number;
      familyName?: string;
      familyPin: string;
      fullName: string;
      displayName: string;
      email: string;
      phone?: string | null;
      password: string;
      pin?: string;
      preferredLanguage: 'en' | 'gu';
      avatarColor: string;
    },
    meta: ClientMeta,
  ) {
    const household = await prisma.household.findFirst({
      where: input.householdId
        ? { id: input.householdId, isActive: true }
        : { name: { equals: input.familyName?.trim(), mode: 'insensitive' }, isActive: true },
    });
    if (!household || !household.familyPinHash) {
      throw new NotFoundError('Selected family / household was not found');
    }

    const familyPinValid = await verifySecret(input.familyPin, household.familyPinHash);
    if (!familyPinValid) {
      throw new UnauthorizedError('Incorrect 4-digit Family PIN for this family', 'INVALID_FAMILY_PIN');
    }

    const existingEmail = await prisma.user.findUnique({ where: { email: input.email.trim().toLowerCase() } });
    if (existingEmail) {
      throw new ConflictError('An account with this email already exists');
    }

    const memberRole = await prisma.role.findUnique({ where: { code: RoleCode.FAMILY_MEMBER } });
    if (!memberRole) {
      throw new ValidationError('System roles are not initialized. Run database seed first.');
    }

    const cleanPin = input.pin?.trim() || undefined;
    const passwordHash = await hashSecret(input.password);
    const pinHash = cleanPin ? await hashSecret(cleanPin) : null;

    const createdUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          householdId: household.id,
          roleId: memberRole.id,
          fullName: input.fullName.trim(),
          displayName: input.displayName.trim(),
          email: input.email.trim().toLowerCase(),
          phone: input.phone?.trim() || null,
          avatarColor: input.avatarColor,
          preferredLanguage: input.preferredLanguage,
          lastLoginAt: new Date(),
          credentials: {
            create: {
              passwordHash,
              pinHash,
              pinLength: cleanPin ? cleanPin.length : 4,
              lastPasswordChangeAt: new Date(),
              ...(pinHash ? { lastPinChangeAt: new Date() } : {}),
            },
          },
          notificationPreference: {
            create: { householdId: household.id },
          },
        },
      });

      await auditService.log(
        {
          householdId: household.id,
          actorId: user.id,
          accountOwnerId: user.id,
          actionType: 'MEMBER_REGISTERED',
          module: 'AUTH',
          affectedRecordId: user.id,
          newValues: { fullName: user.fullName, email: user.email, householdId: household.id },
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return user;
    }, { maxWait: 10000, timeout: 25000 });

    const authUser = await authRepository.findUserForAuth({ userId: createdUser.id });
    if (!authUser) throw new NotFoundError('Registered member not found');
    return this.issueSessionTokens(authUser, 'REGISTER_MEMBER', meta);
  }

  private async validateActiveUserForAuth(
    user: Awaited<ReturnType<typeof authRepository.findUserForAuth>>,
    identifierLabel: string,
    meta: ClientMeta,
  ) {
    if (!user || !user.credentials) {
      throw new UnauthorizedError('Invalid credentials', 'INVALID_CREDENTIALS');
    }

    if (user.status === UserStatus.INACTIVE) {
      await auditService.log({
        householdId: user.householdId,
        actorId: user.id,
        accountOwnerId: user.id,
        actionType: 'LOGIN_ATTEMPT_INACTIVE',
        module: 'AUTH',
        status: AuditStatus.FAILURE,
        metadata: { identifierLabel },
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw new ForbiddenError('This member account has been deactivated. Contact administrator.', 'ACCOUNT_INACTIVE');
    }

    if (user.credentials.lockedUntil && user.credentials.lockedUntil > new Date()) {
      throw new ForbiddenError(
        `Account is temporarily locked until ${user.credentials.lockedUntil.toISOString()}`,
        'ACCOUNT_LOCKED',
      );
    }

    // Auto-unlock if lock window has passed
    if (user.status === UserStatus.LOCKED && (!user.credentials.lockedUntil || user.credentials.lockedUntil <= new Date())) {
      await prisma.$transaction([
        prisma.user.update({ where: { id: user.id }, data: { status: UserStatus.ACTIVE } }),
        prisma.userCredential.update({
          where: { userId: user.id },
          data: { failedAttempts: 0, lockedUntil: null },
        }),
      ]);
      user.status = UserStatus.ACTIVE;
      user.credentials.failedAttempts = 0;
    }

    return user;
  }

  private async issueSessionTokens(
    user: NonNullable<Awaited<ReturnType<typeof authRepository.findUserForAuth>>>,
    authMethod: string,
    meta: ClientMeta,
  ) {
    const familyId = uuidv4();
    const refreshExpiresMs = parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN);
    const sessionExpiresAt = new Date(Date.now() + refreshExpiresMs);

    const { session, tokenRecord } = await authRepository.createSessionAndRefreshToken({
      householdId: user.householdId,
      userId: user.id,
      authMethod,
      deviceInfo: meta.deviceInfo,
      ipAddress: meta.ipAddress,
      sessionExpiresAt,
      familyId,
      placeholderHash: `pending-${uuidv4()}`,
    });

    const refreshToken = signRefreshToken({
      sub: String(user.id),
      householdId: user.householdId,
      familyId,
      sessionId: session.id,
      tokenId: String(tokenRecord.id),
    });

    await prisma.refreshToken.update({
      where: { id: tokenRecord.id },
      data: { tokenHash: hashToken(refreshToken) },
    });

    const accessToken = signAccessToken({
      sub: String(user.id),
      householdId: user.householdId,
      role: user.role.code,
      sessionId: session.id,
      accountOwnerId: user.id,
      entryMode: EntryMode.SELF,
    });

    return {
      accessToken,
      refreshToken,
      sessionId: session.id,
      user: {
        id: user.id,
        householdId: user.householdId,
        householdName: user.household.name,
        currency: user.household.currency,
        fullName: user.fullName,
        displayName: user.displayName,
        email: user.email,
        avatarColor: user.avatarColor,
        profileImageUrl: user.profileImageUrl,
        preferredLanguage: user.preferredLanguage,
        role: user.role.code,
        permissions: buildPermissions(user),
        entryMode: EntryMode.SELF,
        accountOwnerId: user.id,
        householdSettings: user.household.householdSettings,
      },
    };
  }

  async loginWithPassword(
    input: { userId?: number; email?: string; password: string },
    meta: ClientMeta,
  ) {
    const rawUser = await authRepository.findUserForAuth({
      userId: input.userId,
      email: input.email,
    });
    const user = await this.validateActiveUserForAuth(
      rawUser,
      input.email ?? (input.userId ? String(input.userId) : 'unknown'),
      meta,
    );

    const valid = await verifySecret(input.password, user.credentials!.passwordHash);
    if (!valid) {
      const lockInfo = await authRepository.recordFailedAttempt(
        user.id,
        env.MAX_FAILED_LOGIN_ATTEMPTS,
        env.LOCKOUT_DURATION_MINUTES,
      );
      await auditService.log({
        householdId: user.householdId,
        actorId: user.id,
        accountOwnerId: user.id,
        actionType: 'LOGIN_FAILURE',
        module: 'AUTH',
        status: AuditStatus.FAILURE,
        metadata: { method: 'PASSWORD', locked: lockInfo?.shouldLock ?? false },
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw new UnauthorizedError(
        lockInfo?.shouldLock
          ? 'Too many failed attempts. Account temporarily locked.'
          : 'Invalid email or password',
        lockInfo?.shouldLock ? 'ACCOUNT_LOCKED' : 'INVALID_CREDENTIALS',
      );
    }

    await authRepository.updateLoginSuccess(user.id);
    const result = await this.issueSessionTokens(user, 'PASSWORD', meta);

    await auditService.log({
      householdId: user.householdId,
      actorId: user.id,
      accountOwnerId: user.id,
      actionType: 'LOGIN_SUCCESS',
      module: 'AUTH',
      affectedRecordId: result.sessionId,
      metadata: { method: 'PASSWORD' },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return result;
  }

  async loginWithPin(input: { userId: number; pin: string }, meta: ClientMeta) {
    const rawUser = await authRepository.findUserForAuth({ userId: input.userId });
    const user = await this.validateActiveUserForAuth(rawUser, String(input.userId), meta);

    if (!user.credentials?.pinHash) {
      throw new ValidationError('PIN login is not configured for this member. Please use password login.');
    }

    const valid = await verifySecret(input.pin, user.credentials.pinHash);
    if (!valid) {
      const lockInfo = await authRepository.recordFailedAttempt(
        user.id,
        env.MAX_FAILED_LOGIN_ATTEMPTS,
        env.LOCKOUT_DURATION_MINUTES,
      );
      await auditService.log({
        householdId: user.householdId,
        actorId: user.id,
        accountOwnerId: user.id,
        actionType: 'PIN_LOGIN_FAILURE',
        module: 'AUTH',
        status: AuditStatus.FAILURE,
        metadata: { method: 'PIN', locked: lockInfo?.shouldLock ?? false },
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw new UnauthorizedError(
        lockInfo?.shouldLock
          ? 'Too many failed PIN attempts. Account temporarily locked.'
          : 'Invalid PIN',
        lockInfo?.shouldLock ? 'ACCOUNT_LOCKED' : 'INVALID_PIN',
      );
    }

    await authRepository.updateLoginSuccess(user.id);
    const result = await this.issueSessionTokens(user, 'PIN', meta);

    await auditService.log({
      householdId: user.householdId,
      actorId: user.id,
      accountOwnerId: user.id,
      actionType: 'PIN_LOGIN_SUCCESS',
      module: 'AUTH',
      affectedRecordId: result.sessionId,
      metadata: { method: 'PIN', pinResetRequired: user.credentials.pinResetRequired },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return {
      ...result,
      pinResetRequired: user.credentials.pinResetRequired,
    };
  }

  async loginWithFamilyPin(input: { userId: number; familyPin: string }, meta: ClientMeta) {
    const rawUser = await authRepository.findUserForAuth({ userId: input.userId });
    const user = await this.validateActiveUserForAuth(rawUser, String(input.userId), meta);

    if (user.role.code === RoleCode.SUPER_ADMIN) {
      throw new ForbiddenError('Administrators must sign in using email and password');
    }
    if (!user.household?.familyPinHash || !user.household.isActive) {
      throw new UnauthorizedError('Family PIN is not configured for this household', 'INVALID_FAMILY_PIN');
    }

    const valid = await verifySecret(input.familyPin, user.household.familyPinHash);
    if (!valid) {
      const lockInfo = await authRepository.recordFailedAttempt(
        user.id,
        env.MAX_FAILED_LOGIN_ATTEMPTS,
        env.LOCKOUT_DURATION_MINUTES,
      );
      await auditService.log({
        householdId: user.householdId,
        actorId: user.id,
        accountOwnerId: user.id,
        actionType: 'FAMILY_PIN_LOGIN_FAILURE',
        module: 'AUTH',
        status: AuditStatus.FAILURE,
        metadata: { method: 'FAMILY_PIN', locked: lockInfo?.shouldLock ?? false },
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw new UnauthorizedError(
        lockInfo?.shouldLock
          ? 'Too many failed Family PIN attempts. Account temporarily locked.'
          : 'Invalid 4-digit Family PIN',
        lockInfo?.shouldLock ? 'ACCOUNT_LOCKED' : 'INVALID_FAMILY_PIN',
      );
    }

    await authRepository.updateLoginSuccess(user.id);
    const result = await this.issueSessionTokens(user, 'FAMILY_PIN', meta);

    await auditService.log({
      householdId: user.householdId,
      actorId: user.id,
      accountOwnerId: user.id,
      actionType: 'FAMILY_PIN_LOGIN_SUCCESS',
      module: 'AUTH',
      affectedRecordId: result.sessionId,
      metadata: { method: 'FAMILY_PIN' },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return result;
  }

  async resetFamilyPin(
    operatorId: number,
    householdId: number,
    input: { currentFamilyPin?: string; currentPassword?: string; newFamilyPin: string },
    meta: ClientMeta,
  ) {
    const [household, operator] = await Promise.all([
      prisma.household.findUnique({ where: { id: householdId } }),
      prisma.user.findFirst({
        where: { id: operatorId, householdId },
        include: { credentials: true },
      }),
    ]);

    if (!household || !operator || !operator.credentials) {
      throw new NotFoundError('Household or authenticated member not found');
    }

    let verified = false;
    if (input.currentFamilyPin && household.familyPinHash) {
      verified = await verifySecret(input.currentFamilyPin, household.familyPinHash);
    }
    if (!verified && input.currentPassword) {
      verified = await verifySecret(input.currentPassword, operator.credentials.passwordHash);
    }
    if (!verified) {
      throw new UnauthorizedError('Current Family PIN or password is incorrect');
    }

    const nextHash = await hashSecret(input.newFamilyPin);
    await prisma.$transaction([
      prisma.household.update({
        where: { id: householdId },
        data: { familyPinHash: nextHash },
      }),
    ]);

    await auditService.log({
      householdId,
      actorId: operatorId,
      accountOwnerId: operatorId,
      actionType: 'FAMILY_PIN_RESET',
      module: 'AUTH',
      affectedRecordId: householdId,
      metadata: { resetBy: operator.displayName },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return { householdId, updated: true };
  }

  async refreshAccessToken(rawRefreshToken: string, meta: ClientMeta) {
    let payload;
    try {
      payload = verifyRefreshToken(rawRefreshToken);
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
    }

    const tokenHash = hashToken(rawRefreshToken);
    const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!stored) {
      throw new UnauthorizedError('Refresh token not recognized', 'INVALID_REFRESH_TOKEN');
    }

    // Reuse detection: if token was already revoked, revoke entire family & session
    if (stored.isRevoked) {
      await prisma.$transaction([
        prisma.refreshToken.updateMany({
          where: { familyId: stored.familyId },
          data: { isRevoked: true, revokedAt: new Date() },
        }),
        ...(stored.sessionId
          ? [
              prisma.loginSession.update({
                where: { id: stored.sessionId },
                data: { isActive: false, revokedAt: new Date() },
              }),
            ]
          : []),
      ]);
      await auditService.log({
        householdId: stored.householdId,
        actorId: stored.userId,
        actionType: 'REFRESH_TOKEN_REUSE_DETECTED',
        module: 'AUTH',
        status: AuditStatus.FAILURE,
        metadata: { familyId: stored.familyId },
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw new UnauthorizedError('Refresh token reuse detected. Session revoked.', 'TOKEN_REUSE');
    }

    if (stored.expiresAt <= new Date()) {
      throw new UnauthorizedError('Refresh token has expired', 'REFRESH_TOKEN_EXPIRED');
    }

    const user = await authRepository.findUserForAuth({ userId: stored.userId });
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenError('Account is inactive or unavailable', 'ACCOUNT_INACTIVE');
    }

    const nextExpiresAt = new Date(Date.now() + parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN));

    const nextRefreshToken = await prisma.$transaction(async (tx) => {
      const nextTokenRecord = await tx.refreshToken.create({
        data: {
          householdId: user.householdId,
          userId: user.id,
          tokenHash: `pending-${uuidv4()}`,
          familyId: stored.familyId,
          sessionId: stored.sessionId,
          expiresAt: nextExpiresAt,
        },
      });

      const signed = signRefreshToken({
        sub: String(user.id),
        householdId: user.householdId,
        familyId: stored.familyId,
        sessionId: payload.sessionId,
        tokenId: String(nextTokenRecord.id),
      });

      await tx.refreshToken.update({
        where: { id: nextTokenRecord.id },
        data: { tokenHash: hashToken(signed) },
      });

      await tx.refreshToken.update({
        where: { id: stored.id },
        data: { isRevoked: true, revokedAt: new Date(), replacedById: nextTokenRecord.id },
      });

      if (stored.sessionId) {
        await tx.loginSession.update({
          where: { id: stored.sessionId },
          data: { expiresAt: nextExpiresAt, lastActivityAt: new Date() },
        });
      }

      return signed;
    });

    const accessToken = signAccessToken({
      sub: String(user.id),
      householdId: user.householdId,
      role: user.role.code,
      sessionId: payload.sessionId,
      accountOwnerId: user.id,
      entryMode: EntryMode.SELF,
    });

    return { accessToken, refreshToken: nextRefreshToken };
  }

  async logout(operatorId: number, householdId: number, sessionId: number, meta: ClientMeta) {
    await prisma.$transaction([
      prisma.loginSession.updateMany({
        where: { id: sessionId, userId: operatorId, householdId },
        data: { isActive: false, revokedAt: new Date() },
      }),
      prisma.refreshToken.updateMany({
        where: { sessionId, userId: operatorId, householdId, isRevoked: false },
        data: { isRevoked: true, revokedAt: new Date() },
      }),
    ]);

    await auditService.log({
      householdId,
      actorId: operatorId,
      accountOwnerId: operatorId,
      actionType: 'LOGOUT',
      module: 'AUTH',
      affectedRecordId: sessionId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });
  }

  async startAssistedAccess(
    operatorId: number,
    householdId: number,
    role: RoleCode,
    sessionId: number,
    input: { accountOwnerId: number; reason: string },
    meta: ClientMeta,
  ) {
    if (input.accountOwnerId === operatorId) {
      throw new ValidationError('Account owner cannot be the same as the authenticated operator');
    }

    const owner = await prisma.user.findFirst({
      where: { id: input.accountOwnerId, householdId },
      include: { role: true },
    });
    if (!owner) {
      throw new NotFoundError('Target family member not found in household');
    }
    if (owner.status === UserStatus.INACTIVE) {
      throw new ForbiddenError('Cannot assist an inactive member account');
    }

    // Explicit assisted-access permission is required for non-SUPER_ADMIN, and verified for all
    const permissionGrant = await prisma.assistedAccessPermission.findFirst({
      where: {
        householdId,
        granteeId: operatorId,
        ownerId: input.accountOwnerId,
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    });

    if (!permissionGrant && role !== RoleCode.SUPER_ADMIN && role !== RoleCode.ADMIN) {
      await auditService.log({
        householdId,
        actorId: operatorId,
        accountOwnerId: input.accountOwnerId,
        actionType: 'ASSISTED_ACCESS_DENIED',
        module: 'AUTH',
        status: AuditStatus.FAILURE,
        metadata: { reason: input.reason },
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw new ForbiddenError(
        'You do not have assisted-access permission for this family member',
        'ASSISTED_ACCESS_FORBIDDEN',
      );
    }

    const accessToken = signAccessToken({
      sub: String(operatorId),
      householdId,
      role,
      sessionId,
      accountOwnerId: owner.id,
      entryMode: EntryMode.ASSISTED,
    });

    await auditService.log({
      householdId,
      actorId: operatorId,
      accountOwnerId: owner.id,
      actionType: 'ASSISTED_ACCESS_START',
      module: 'AUTH',
      affectedRecordId: owner.id,
      metadata: {
        reason: input.reason,
        grantId: permissionGrant?.id ?? 'ADMIN_OVERRIDE',
        ownerDisplayName: owner.displayName,
      },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    // Notify account owner about assisted session
    await prisma.notification.create({
      data: {
        householdId,
        userId: owner.id,
        type: 'ASSISTED_ACCESS',
        title: 'Assisted Access Started',
        message: `An authorised family member started an assisted session for your account (${input.reason}).`,
        metadata: { operatorId, reason: input.reason },
      },
    });

    return {
      accessToken,
      entryMode: EntryMode.ASSISTED,
      accountOwner: {
        id: owner.id,
        displayName: owner.displayName,
        fullName: owner.fullName,
        avatarColor: owner.avatarColor,
      },
      assistedPermissions: permissionGrant ?? {
        canAddHomeExpense: true,
        canAddPersonalExpense: false,
        canAddCashTransaction: true,
        canAddDebt: true,
      },
    };
  }

  async endAssistedAccess(
    operatorId: number,
    householdId: number,
    role: RoleCode,
    sessionId: number,
    previousOwnerId: number,
    meta: ClientMeta,
  ) {
    const accessToken = signAccessToken({
      sub: String(operatorId),
      householdId,
      role,
      sessionId,
      accountOwnerId: operatorId,
      entryMode: EntryMode.SELF,
    });

    await auditService.log({
      householdId,
      actorId: operatorId,
      accountOwnerId: previousOwnerId,
      actionType: 'ASSISTED_ACCESS_END',
      module: 'AUTH',
      affectedRecordId: previousOwnerId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return { accessToken, entryMode: EntryMode.SELF, accountOwnerId: operatorId };
  }

  async resetPin(
    operatorId: number,
    householdId: number,
    role: RoleCode,
    input: { targetUserId?: number; currentPassword?: string; newPin: string },
    meta: ClientMeta,
  ) {
    const targetId = input.targetUserId ?? operatorId;
    const isAdminReset = targetId !== operatorId;

    if (isAdminReset && role !== RoleCode.SUPER_ADMIN && role !== RoleCode.ADMIN) {
      throw new ForbiddenError('Only administrators can reset another member’s PIN');
    }

    const target = await prisma.user.findFirst({
      where: { id: targetId, householdId },
      include: { credentials: true },
    });
    if (!target || !target.credentials) {
      throw new NotFoundError('Member not found');
    }

    if (!isAdminReset) {
      if (!input.currentPassword) {
        throw new ValidationError('Current password is required to reset your own PIN');
      }
      const ok = await verifySecret(input.currentPassword, target.credentials.passwordHash);
      if (!ok) {
        throw new UnauthorizedError('Current password is incorrect');
      }
    }

    const pinHash = await hashSecret(input.newPin);
    await prisma.$transaction([
      prisma.userCredential.update({
        where: { userId: target.id },
        data: {
          pinHash,
          pinLength: input.newPin.length,
          pinResetRequired: isAdminReset,
          failedAttempts: 0,
          lockedUntil: null,
          lastPinChangeAt: new Date(),
        },
      }),
      prisma.user.update({
        where: { id: target.id },
        data: {
          status: target.status === UserStatus.LOCKED ? UserStatus.ACTIVE : target.status,
        },
      }),
    ]);

    await auditService.log({
      householdId,
      actorId: operatorId,
      accountOwnerId: target.id,
      actionType: isAdminReset ? 'ADMIN_PIN_RESET' : 'SELF_PIN_RESET',
      module: 'AUTH',
      affectedRecordId: target.id,
      metadata: { pinLength: input.newPin.length },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return { userId: target.id, pinResetRequired: isAdminReset };
  }

  async getCurrentSessionContext(operatorId: number, accountOwnerId: number, entryMode: EntryMode) {
    const [operator, owner] = await Promise.all([
      authRepository.findUserByIdWithContext(operatorId),
      accountOwnerId !== operatorId
        ? authRepository.findUserByIdWithContext(accountOwnerId)
        : Promise.resolve(null),
    ]);

    if (!operator) {
      throw new NotFoundError('Authenticated user not found');
    }

    const permSet = new Set<string>(
      operator.role.rolePermissions.map((rp) => rp.permission.code),
    );
    for (const up of operator.userPermissions) {
      if (up.granted) permSet.add(up.permission.code);
      else permSet.delete(up.permission.code);
    }

    return {
      operator: {
        id: operator.id,
        householdId: operator.householdId,
        householdName: operator.household.name,
        currency: operator.household.currency,
        fullName: operator.fullName,
        displayName: operator.displayName,
        email: operator.email,
        phone: operator.phone,
        avatarColor: operator.avatarColor,
        profileImageUrl: operator.profileImageUrl,
        preferredLanguage: operator.preferredLanguage,
        role: operator.role.code,
        permissions: Array.from(permSet),
        defaultPaymentSource: operator.defaultPaymentSource,
        householdSettings: operator.household.householdSettings,
      },
      accountOwner: owner
        ? {
            id: owner.id,
            fullName: owner.fullName,
            displayName: owner.displayName,
            avatarColor: owner.avatarColor,
          }
        : {
            id: operator.id,
            fullName: operator.fullName,
            displayName: operator.displayName,
            avatarColor: operator.avatarColor,
          },
      entryMode,
    };
  }
}

export const authService = new AuthService();
