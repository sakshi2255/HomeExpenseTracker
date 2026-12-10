# Authentication & Security Architecture

## 1. Authentication Flows
1. **Profile Selection (`GET /api/auth/profiles`)**: Lists active household member cards without exposing credentials.
2. **PIN Login (`POST /api/auth/pin-login`)**: 4- or 6-digit PIN verified against bcrypt `pin_hash`.
3. **Password Login (`POST /api/auth/login`)**: Email or userId + password verified against bcrypt `password_hash`.
4. **Refresh Token Rotation (`POST /api/auth/refresh`)**: Refresh tokens are stored as SHA-256 hashes with a `family_id`. Every refresh revokes the old token and issues a replacement; reuse of an already-revoked token revokes the entire family and login session.
5. **Account Lockout**: After `MAX_FAILED_LOGIN_ATTEMPTS` (default `5`), the account locks for `LOCKOUT_DURATION_MINUTES` (default `15`).

## 2. Assisted Member Access (Dual Identity)
- An authorised operator calls `POST /api/auth/assisted-access` with `{ accountOwnerId, reason }`.
- Backend verifies an active `assisted_access_permissions` grant (or Admin role), logs `ASSISTED_ACCESS_START`, notifies the account owner, and issues a short-lived access token carrying:
  - `sub`: `actualOperatorId`
  - `accountOwnerId`: assisted member's ID
  - `entryMode`: `ASSISTED`
- Every subsequent transaction stores **both** `accountOwnerId` and `actualOperatorId` so impersonation never occurs silently.

## 3. Security Controls
- **RBAC**: `SUPER_ADMIN`, `ADMIN`, `FAMILY_MEMBER` + per-user permission overrides.
- **Household Isolation**: Every query filters by `req.auth.householdId`.
- **Payment Source Safety**: Only `lastFourDigits` is permitted (`^\d{4}$`); full card numbers, CVVs, and PINs are never stored.
- **Sensitive Data Redaction**: `redactSensitiveData` strips password, PIN, token, and CVV fields before writing JSON audit snapshots.
- **Transport & API Protection**: Helmet security headers, strict Zod validation, rate limiting (`authRateLimiter`, `apiRateLimiter`), and parameterized Prisma queries preventing SQL injection.
