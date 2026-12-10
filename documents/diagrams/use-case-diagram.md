# Use Case Diagram

```mermaid
flowchart LR
    FM(["Family Member"])
    AD(["Administrator / Super Admin"])

    subgraph FEM["Family Expense Manager"]
        UC1["Select Profile & Sign In (PIN / Password)"]
        UC2["Record & View Home Expenses"]
        UC3["Record Private Personal Expenses"]
        UC4["Track Money Lent / Borrowed & Repayments"]
        UC5["Manage Cash Wallet & Bank-to-Cash Transfers"]
        UC6["Confirm Monthly Status (No Expenses / Completed)"]
        UC7["Use Auditable Assisted Access"]
        UC8["View Reports & Export PDF / Excel / CSV"]
        UC9["Manage Members, Categories & Roles"]
        UC10["Inspect Append-Only Activity & Audit Logs"]
    end

    FM --> UC1
    FM --> UC2
    FM --> UC3
    FM --> UC4
    FM --> UC5
    FM --> UC6
    FM --> UC7
    FM --> UC8

    AD --> UC1
    AD --> UC2
    AD --> UC4
    AD --> UC5
    AD --> UC8
    AD --> UC9
    AD --> UC10
```
