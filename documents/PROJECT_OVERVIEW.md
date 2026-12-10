# Project Overview

## 1. Purpose
**Family Expense Manager** is a private household financial management system designed for exclusive use by members of one household. It replaces scattered spreadsheets and paper notebooks with an accessible mobile application backed by a relational PostgreSQL database.

## 2. Key Capabilities
- **Shared Home Expenses**: Track household groceries, utility bills, fuel, maintenance, and medical costs with category, payment source, and receipt support.
- **Private Personal Expenses**: Isolated personal expenditure tracking per member, respecting configurable household privacy settings and excluded from household totals.
- **Debt Management**: Separate tracking for **Money Lent** and **Money Borrowed**, supporting independent partial/full repayments, interest separation, and overdue detection.
- **Cash Management**: Ledger-backed cash wallets (`SHARED_HOUSEHOLD` and `INDIVIDUAL`) where balances are computed from persisted `cash_transactions` and bank-to-cash transfers never inflate expense totals.
- **Payment Sources & Categories**: Database-driven accounts (Cash, UPI, Bank Account, Debit Card, Credit Card) without storing full card numbers, CVVs, or PINs; configurable categories with English and Gujarati labels and archival protection.
- **Quick Member Access & Assisted Entry**: Family profile card selection with 4/6-digit PIN or password sign-in, plus explicit **Assisted Access** recording both `accountOwnerId` and `actualOperatorId`.
- **Dynamic Reports & Exports**: Real-time charts and aggregates by date preset, category, member, and payment source with **PDF**, **Excel (.xlsx)**, and **CSV** export.
- **Administration & Audit Trail**: Append-only `activity_logs`, monthly submission confirmation (`COMPLETED` / `NO_EXPENSES` / `PENDING`), member management, and JSON household backup.

## 3. Accessibility Focus
Designed for elderly family members with high-contrast Teal/Navy surfaces, 52–56px touch targets, large typography, numeric PIN keypad, minimal typing, confirmation modals, and **English / ગુજરાતી (Gujarati)** language switching.
