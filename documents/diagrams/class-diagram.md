# Class Diagram (Backend MVC & Services)

```mermaid
classDiagram
    class AuthService {
        +getSelectableProfiles()
        +loginWithPassword(input, meta)
        +loginWithPin(input, meta)
        +refreshAccessToken(token, meta)
        +startAssistedAccess(operatorId, householdId, role, sessionId, input)
        +resetPin(operatorId, householdId, role, input)
    }

    class ExpenseService {
        +listHomeExpenses(householdId, query)
        +createHomeExpense(auth, input)
        +updateHomeExpense(auth, id, input)
        +deleteHomeExpense(auth, id)
        +listPersonalExpenses(auth, query)
        +createPersonalExpense(auth, input)
    }

    class DebtService {
        +listDebts(householdId, filters)
        +createDebt(auth, input)
        +recordRepayment(auth, debtId, input)
        +deleteDebt(auth, id)
    }

    class CashService {
        +getCashOverview(auth)
        +getVerifiedBalance(auth, walletId)
        +recordTransaction(auth, input)
        +recordTransfer(auth, input)
    }

    class ReportService {
        +getDashboard(auth, filter)
        +getCategoryReport(auth, filter)
        +getMemberReport(auth, filter)
        +exportReport(auth, format, reportType, filter)
    }

    class AuditService {
        +log(input, tx)
        +logFromRequest(req, params, tx)
    }

    AuthService --> AuditService
    ExpenseService --> AuditService
    DebtService --> AuditService
    CashService --> AuditService
    ReportService --> AuditService
```
