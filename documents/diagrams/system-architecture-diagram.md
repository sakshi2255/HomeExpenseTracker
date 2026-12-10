# System Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Mobile Client (React Native + Expo + TypeScript)"]
        UI["40 Accessible Screens (EN / GU)"]
        RQ["TanStack Query + React Hook Form + Zod"]
        AX["Axios Client + SecureStore JWT"]
        UI --> RQ --> AX
    end

    subgraph Backend["Backend REST API (Node.js + Express + TypeScript)"]
        MW["Auth / RBAC / RateLimit / Zod Validation"]
        CTRL["Controllers (HTTP Layer)"]
        SVC["Services (Business Logic & Audit)"]
        REPO["Repositories (Prisma Queries)"]
        MW --> CTRL --> SVC --> REPO
    end

    subgraph DB["PostgreSQL 18 Database"]
        PG[("27+ Normalized Relational Tables (UUID, DECIMAL, UTC)")]
    end

    AX <-->|"HTTPS / JSON + Bearer JWT"| MW
    REPO <-->|"ACID Transactions ($transaction)"| PG
```
