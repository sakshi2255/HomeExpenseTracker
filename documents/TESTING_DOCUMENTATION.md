# Testing Documentation

## 1. Test Suites Implemented

### Backend (`backend/tests/`)
- `tests/unit/utils.test.ts` (6 tests): Bcrypt secret hashing, JWT dual-identity token verification, SHA-256 token hashing, Decimal precision, date preset resolution, sensitive data redaction.
- `tests/unit/services.test.ts` (5 tests): Personal expense privacy enforcement, archived category rejection, debt overpayment rejection, partial repayment balance/status calculation, cash withdrawal balance guard.
- `tests/integration/api.test.ts` (6 tests): Supertest HTTP checks on `/api/health`, `/api/docs.json`, `401` unauthenticated rejection, `422` Zod validation errors, `403` RBAC admin route guard, negative expense rejection.
- `tests/e2e/workflow.test.ts` (2 tests): Assisted access dual-identity attribution (`accountOwnerId` vs `actualOperatorId`) and Bank-to-Cash transfer ledger isolation.

### Frontend (`frontend/__tests__/`)
- `formatters.test.ts` (4 tests): INR formatting, initials extraction, date formatting, English/Gujarati translation key parity.
- `screens.test.tsx` (2 tests): Dynamic `ProfileSelectionScreen` profile rendering & navigation, `ExpenseForm` Zod validation guard.

## 2. Running Tests & Quality Checks

### Backend
```powershell
cd backend
npm run typecheck
npm run build
npm test
npm run lint
```

### Frontend
```powershell
cd frontend
npm run typecheck
npm test
npm run lint
```
