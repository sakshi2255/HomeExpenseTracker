# Entity Relationship Diagram

```mermaid
erDiagram
    HOUSEHOLDS ||--o{ USERS : contains
    ROLES ||--o{ USERS : assigns
    USERS ||--|| USER_CREDENTIALS : has
    USERS ||--o{ LOGIN_SESSIONS : opens
    USERS ||--o{ ASSISTED_ACCESS_PERMISSIONS : grants
    HOUSEHOLDS ||--o{ EXPENSE_CATEGORIES : defines
    HOUSEHOLDS ||--o{ PAYMENT_SOURCES : owns
    HOUSEHOLDS ||--o{ HOME_EXPENSES : tracks
    HOUSEHOLDS ||--o{ PERSONAL_EXPENSES : tracks
    EXPENSE_CATEGORIES ||--o{ HOME_EXPENSES : categorizes
    EXPENSE_CATEGORIES ||--o{ PERSONAL_EXPENSES : categorizes
    PAYMENT_SOURCES ||--o{ HOME_EXPENSES : pays
    USERS ||--o{ HOME_EXPENSES : "owns / operates"
    HOUSEHOLDS ||--o{ DEBTS : tracks
    DEBTS ||--o{ DEBT_REPAYMENTS : settles
    HOUSEHOLDS ||--o{ CASH_WALLETS : holds
    CASH_WALLETS ||--o{ CASH_TRANSACTIONS : logs
    FINANCIAL_TRANSFERS ||--o{ CASH_TRANSACTIONS : generates
    HOUSEHOLDS ||--o{ ACTIVITY_LOGS : audits
    USERS ||--o{ MONTHLY_SUBMISSIONS : confirms
```
