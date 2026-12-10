# Database Design & PostgreSQL Schema

## 1. Design Principles
- **Primary Keys**: UUID v4 (`@default(uuid()) @db.Uuid`) on all tables.
- **Household Isolation**: Every domain table carries `household_id` foreign key referencing `households(id)`.
- **Monetary Precision**: All monetary values use PostgreSQL `DECIMAL(14, 2)` (never `FLOAT`/`DOUBLE`).
- **Timestamps**: Stored consistently in UTC (`TIMESTAMPTZ`) and formatted in user local timezone on the mobile client.
- **Soft Deletion**: Financial tables (`home_expenses`, `personal_expenses`, `debts`, `payment_sources`) preserve history via `is_deleted` / `deleted_at` / `deleted_by_id`.
- **Dual Identity Attribution**: Expenses, debts, repayments, cash transactions, and transfers record `account_owner_id`, `actual_operator_id`, and `entry_mode` (`SELF` | `ASSISTED`).

## 2. Table Groups (`backend/prisma/schema.prisma`)

| Group | Tables |
|---|---|
| **Auth & Members** | `households`, `roles`, `permissions`, `role_permissions`, `users`, `user_credentials`, `user_permissions`, `assisted_access_permissions`, `login_sessions`, `refresh_tokens` |
| **Master Data** | `expense_categories`, `payment_sources` |
| **Expenses** | `home_expenses`, `personal_expenses`, `expense_attachments` |
| **Debt** | `debts`, `debt_repayments`, `debt_participants` |
| **Cash & Transfers** | `cash_wallets`, `cash_transactions`, `financial_transfers` |
| **Administration** | `activity_logs`, `monthly_submissions`, `notifications`, `notification_preferences` |
| **Configuration** | `household_settings`, `application_settings` |

## 3. Financial Integrity Constraints
The SQL migration `backend/prisma/migrations/20261210000000_init/migration.sql` enforces PostgreSQL `CHECK` constraints:
- `home_expenses_amount_positive`: `amount > 0`
- `personal_expenses_amount_positive`: `amount > 0`
- `debts_original_amount_positive`: `original_amount > 0`
- `debts_outstanding_non_negative`: `outstanding_amount >= 0`
- `debt_repayments_total_positive`: `total_amount > 0`
- `cash_transactions_amount_positive`: `amount > 0`
- `financial_transfers_amount_positive`: `amount > 0`
