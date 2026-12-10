# Activity Diagram (Debt Repayment Workflow)

```mermaid
flowchart TD
    Start(["Start Repayment"]) --> Fetch["Fetch Debt & Existing Repayments"]
    Fetch --> CheckStatus{"Debt Active / Partially Paid?"}
    CheckStatus -- "No" --> ErrStatus["Reject: Debt Completed/Cancelled"]
    CheckStatus -- "Yes" --> CalcOut["Compute Remaining Principal = Original - Sum(Repaid)"]
    CalcOut --> CheckAmt{"Principal <= Remaining?"}
    CheckAmt -- "No" --> ErrAmt["Reject: Exceeds Outstanding Principal"]
    CheckAmt -- "Yes" --> InsertRep["Insert Independent DebtRepayment Row"]
    InsertRep --> UpdateDebt["Update Debt outstandingAmount & Status"]
    UpdateDebt --> Audit["Append DEBT_REPAYMENT_RECORDED Audit Log"]
    Audit --> End(["Return Updated Balance"])
```
