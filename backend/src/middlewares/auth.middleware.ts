import { NextFunction, Request, Response } from 'express';
import { EntryMode, UserStatus } from '@prisma/client';
import { prisma } from '../database/prisma';
import { verifyAccessToken } from '../utils/crypto';
import { ForbiddenError, UnauthorizedError } from '../utils/appError';

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or invalid authorization header', 'MISSING_TOKEN');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedError('Empty authorization token', 'MISSING_TOKEN');
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new UnauthorizedError('Invalid or expired access token', 'INVALID_TOKEN');
    }

    const operatorId = Number(payload.sub);
    if (!Number.isInteger(operatorId) || operatorId <= 0) {
      throw new UnauthorizedError('Invalid user subject in token', 'INVALID_TOKEN');
    }

    const session = await prisma.loginSession.findFirst({
      where: {
        id: payload.sessionId,
        userId: operatorId,
        householdId: payload.householdId,
        isActive: true,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!session) {
      throw new UnauthorizedError('Session has expired or been revoked', 'SESSION_EXPIRED');
    }

    const operator = await prisma.user.findFirst({
      where: { id: operatorId, householdId: payload.householdId },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: { permission: true },
            },
          },
        },
        userPermissions: {
          include: { permission: true },
        },
      },
    });

    if (!operator) {
      throw new UnauthorizedError('User account not found', 'USER_NOT_FOUND');
    }

    if (operator.status !== UserStatus.ACTIVE) {
      throw new ForbiddenError('Account is inactive or locked', 'ACCOUNT_INACTIVE');
    }

    const permSet = new Set<string>(
      operator.role.rolePermissions.map((rp) => rp.permission.code),
    );
    for (const up of operator.userPermissions) {
      if (up.granted) {
        permSet.add(up.permission.code);
      } else {
        permSet.delete(up.permission.code);
      }
    }

    const accountOwnerId = payload.accountOwnerId ?? operator.id;
    const entryMode = payload.entryMode ?? EntryMode.SELF;

    if (entryMode === EntryMode.ASSISTED && accountOwnerId !== operator.id) {
      const assistedGrant = await prisma.assistedAccessPermission.findFirst({
        where: {
          householdId: operator.householdId,
          granteeId: operator.id,
          ownerId: accountOwnerId,
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
      });
      if (!assistedGrant) {
        throw new ForbiddenError('Assisted access permission is inactive or expired', 'ASSISTED_ACCESS_REVOKED');
      }
    }

    // Update lastActivityAt asynchronously without blocking request
    prisma.loginSession
      .update({
        where: { id: session.id },
        data: { lastActivityAt: new Date() },
      })
      .catch(() => undefined);

    req.auth = {
      operatorId: operator.id,
      accountOwnerId,
      householdId: operator.householdId,
      role: operator.role.code,
      permissions: Array.from(permSet),
      sessionId: session.id,
      entryMode,
    };

    next();
  } catch (err) {
    next(err);
  }
}
