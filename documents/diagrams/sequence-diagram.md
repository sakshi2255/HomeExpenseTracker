# Sequence Diagrams

## Assisted Expense Entry Sequence
```mermaid
sequenceDiagram
    actor Operator as Authorised Member
    participant App as Mobile App
    participant Auth as AuthController / AuthService
    participant Exp as ExpenseController / ExpenseService
    participant DB as PostgreSQL

    Operator->>App: Select Assisted Access for "Mom"
    App->>Auth: POST /api/auth/assisted-access {accountOwnerId, reason}
    Auth->>DB: Verify AssistedAccessPermission & insert ActivityLog
    Auth-->>App: AccessToken (sub=Operator, accountOwnerId=Mom, entryMode=ASSISTED)
    Operator->>App: Submit Home Expense ₹500 (CASH)
    App->>Exp: POST /api/home-expenses (Bearer Assisted Token)
    Exp->>DB: BEGIN TRANSACTION
    Exp->>DB: INSERT home_expenses (accountOwnerId=Mom, actualOperatorId=Operator)
    Exp->>DB: INSERT cash_transactions (EXPENSE -500) & UPDATE cash_wallets
    Exp->>DB: INSERT activity_logs (HOME_EXPENSE_CREATED)
    Exp->>DB: COMMIT
    Exp-->>App: 201 Created (ExpenseDTO)
```
