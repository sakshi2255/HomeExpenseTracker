# Data Flow Diagrams (Level 0 & Level 1)

## Level 0 Context Diagram
```mermaid
flowchart LR
    Member(["Family Member"]) -->|"PIN/Password, Expenses, Debt, Cash"| FEM["Family Expense Manager System"]
    Admin(["Administrator"]) -->|"Member/Category Config, Audit Queries"| FEM
    FEM -->|"Dashboards, Balances, PDF/Excel/CSV Reports"| Member
    FEM -->|"Household Analytics, Audit Logs, Backups"| Admin
    FEM <-->|"ACID Reads & Writes"| PG[("PostgreSQL")]
```

## Level 1 Data Flow Diagram
```mermaid
flowchart TD
    U(["Authenticated User"]) --> P1["1.0 Auth & Assisted Context"]
    P1 -->|"Verified Operator + Owner"| P2["2.0 Expense Processing"]
    P1 --> P3["3.0 Debt & Repayment Ledger"]
    P1 --> P4["4.0 Cash Wallet & Transfers"]
    P2 -->|"Cash Expense Outflow"| P4
    P2 -->|"Mark Month Completed"| P5["5.0 Monthly Submissions & Audit"]
    P2 --> DB1[("home_expenses / personal_expenses")]
    P3 --> DB2[("debts / debt_repayments")]
    P4 --> DB3[("cash_transactions / financial_transfers")]
    P5 --> DB4[("activity_logs / monthly_submissions")]
    DB1 --> P6["6.0 Dynamic Reports & Export"]
    DB2 --> P6
    DB3 --> P6
```
