# Administrator Manual

## 1. Accessing the Admin Panel
Sign in with an `ADMIN` or `SUPER_ADMIN` account and open **Dashboard → Admin Panel** or **Settings → Admin Panel**.

## 2. Managing Family Members
- Open **Manage Members** to add new family members, assign roles (`FAMILY_MEMBER`, `ADMIN`), set initial passwords/PINs, reset forgotten PINs, activate/deactivate accounts, or grant **Assisted Access** permissions.

## 3. Configuring Categories & Payment Sources
- **Categories**: Add custom categories with English & Gujarati names, icons, colors, and `HOME`/`PERSONAL` scopes. Categories with existing transactions are automatically archived instead of deleted to protect historical reports.
- **Payment Sources**: Add household or member UPI IDs, bank accounts, debit cards, or credit cards using only the account nickname, provider, and last 4 digits.

## 4. Activity & Audit Logs
- Open **Activity & Audit Logs** to inspect every login, expense creation/edit/deletion, debt repayment, cash adjustment, and assisted-access session.
- Audit logs are **append-only** and display both `actor` (physical operator) and `accountOwner`, along with `previousValues` and `newValues`.

## 5. Household Privacy & Backups
- Under **Settings → Application & Privacy Settings**, configure whether administrators can view non-private personal expenses, whether members see household cash balance, and monthly budget limits.
- Under **Settings → Backup & Export**, download a complete JSON snapshot of household records at any time.
