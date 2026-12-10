import { EntryMode, RoleCode } from '@prisma/client';

export interface AccessTokenPayload {
  sub: string; // actualOperatorId as JWT sub string
  householdId: number;
  role: RoleCode;
  sessionId: number;
  accountOwnerId?: number; // present during assisted session
  entryMode: EntryMode;
}

export interface RefreshTokenPayload {
  sub: string;
  householdId: number;
  familyId: string;
  sessionId: number;
  tokenId: string;
}

export interface AuthenticatedContext {
  operatorId: number;
  accountOwnerId: number;
  householdId: number;
  role: RoleCode;
  permissions: string[];
  sessionId: number;
  entryMode: EntryMode;
}
