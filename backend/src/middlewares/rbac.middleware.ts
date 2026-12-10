import { NextFunction, Request, Response } from 'express';
import { RoleCode } from '@prisma/client';
import { ForbiddenError, UnauthorizedError } from '../utils/appError';

export function requireRoles(...allowedRoles: RoleCode[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      return next(new UnauthorizedError());
    }
    if (!allowedRoles.includes(req.auth.role)) {
      return next(
        new ForbiddenError(
          `Access restricted to roles: ${allowedRoles.join(', ')}`,
          'INSUFFICIENT_ROLE',
        ),
      );
    }
    next();
  };
}

export function requirePermissions(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      return next(new UnauthorizedError());
    }
    if (req.auth.role === RoleCode.SUPER_ADMIN) {
      return next();
    }
    const hasAll = requiredPermissions.every((p) => req.auth!.permissions.includes(p));
    if (!hasAll) {
      return next(
        new ForbiddenError(
          'You lack required permissions for this operation',
          'INSUFFICIENT_PERMISSION',
        ),
      );
    }
    next();
  };
}
