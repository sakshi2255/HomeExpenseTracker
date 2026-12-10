# Functional and Non-Functional Requirements

## 1. Functional Requirements

### FR-1: Authentication & Family Member Access
- **FR-1.1**: Display registered family member cards with initials/avatar, display name, role, and account status.
- **FR-1.2**: Support individual login via 4- or 6-digit PIN and email/password authentication.
- **FR-1.3**: Enforce configurable account lockout after failed attempts and support authorized PIN resets.
- **FR-1.4**: Support **Assisted Access** where an authorised operator assists another member while storing both `accountOwnerId` and `actualOperatorId` and `entryMode = ASSISTED`.

### FR-2: Shared Home & Personal Expenses
- **FR-2.1**: CRUD operations (soft delete) for shared home expenses with category, payment method, payment source, date, description, notes, and optional receipt attachment.
- **FR-2.2**: Separate personal expenses table (`personal_expenses`) isolated per member and excluded from household expenditure totals.
- **FR-2.3**: Search, sort, filter by date preset (`today`, `this_week`, `this_month`, `previous_month`, `custom`), category, and payment source.

### FR-3: Debt Management
- **FR-3.1**: Separate tracking for `LENT` and `BORROWED` records.
- **FR-3.2**: Independent `debt_repayments` rows; never overwrite `originalAmount`; compute `outstandingAmount = originalAmount - SUM(principalAmount)`.
- **FR-3.3**: Reject repayments exceeding `outstandingAmount` and automatically transition status (`ACTIVE` → `PARTIALLY_PAID` → `COMPLETED` / `OVERDUE`).

### FR-4: Cash & Payment Source Management
- **FR-4.1**: Track cash opening balances, additions, withdrawals, expenses, transfers, and adjustments via signed ledger rows (`cash_transactions`).
- **FR-4.2**: Record bank-to-cash and wallet-to-wallet transfers via `financial_transfers` without counting them as expenses.
- **FR-4.3**: Manage payment sources with `lastFourDigits` only; never persist card numbers, CVVs, or PINs.

### FR-5: Reports, Administration & Audit Logging
- **FR-5.1**: Dynamic member and administrator dashboards calculated from PostgreSQL data.
- **FR-5.2**: Export reports in PDF, Excel (`.xlsx`), and CSV formats.
- **FR-5.3**: Append-only `activity_logs` recording actor, owner, module, action, previous/new values, metadata, and status.
- **FR-5.4**: Monthly submission tracker supporting explicit `NO_EXPENSES` and `COMPLETED` member confirmations.

## 2. Non-Functional Requirements
- **NFR-1 Security**: Bcrypt hashing (`saltRounds = 12`), JWT access tokens (`15m`), rotating SHA-256 hashed refresh tokens with reuse detection, RBAC, household isolation, Helmet, CORS, and rate limiting.
- **NFR-2 Financial Accuracy**: PostgreSQL `DECIMAL(14, 2)` for all monetary columns, database `CHECK` constraints, and ACID `$transaction` blocks.
- **NFR-3 Usability & Accessibility**: Bilingual English & Gujarati (`en`/`gu`) UI, large touch targets (`>= 50px`), and non-intrusive confirmation dialogs.
- **NFR-4 Maintainability**: Strict MVC separation (`models`, `repositories`, `services`, `controllers`, `routes`, `middlewares`, `validators`) and TypeScript strict mode across frontend and backend.
