# System & MVC Architecture

## 1. Root Folder Structure
```text
HomeExpenses/
├── frontend/                  # Expo React Native TypeScript mobile application
│   └── src/
│       ├── assets/            # images/, icons/, fonts/
│       ├── components/        # common/, forms/, cards/, charts/, modals/, navigation/
│       ├── config/            # API base URL configuration
│       ├── constants/         # Bilingual English/Gujarati i18n dictionary
│       ├── context/           # AuthContext, LanguageContext
│       ├── hooks/             # TanStack Query hooks (useMasterData)
│       ├── navigation/        # AuthStack, MainTabs, RootStack
│       ├── screens/           # 12 domain screen modules (40 implemented screens)
│       ├── services/          # Axios client + token refresh + typed API modules
│       ├── theme/             # Teal/Navy accessible theme & typography
│       ├── types/             # TypeScript domain models
│       └── utils/             # INR/date formatters
├── backend/                   # Node.js + Express + TypeScript + Prisma REST API
│   ├── prisma/                # schema.prisma, SQL migrations, seed.ts
│   ├── src/
│   │   ├── config/            # Environment validation (Zod) & Swagger OpenAPI config
│   │   ├── constants/         # Granular permission codes
│   │   ├── controllers/       # HTTP req/res handlers
│   │   ├── database/          # Prisma client singleton
│   │   ├── jobs/              # Overdue debt check job
│   │   ├── middlewares/       # Auth, RBAC, Zod validation, rate limiting, upload, errors
│   │   ├── models/            # Domain DTOs & mappers
│   │   ├── repositories/      # Data-access queries
│   │   ├── routes/            # Express route definitions
│   │   ├── services/          # Core business logic & ACID transactions
│   │   ├── types/             # Express & auth context typings
│   │   ├── utils/             # Crypto, Decimal, DateRange, Redaction, AppError
│   │   ├── validators/        # Request Zod schemas
│   │   ├── app.ts             # Express app factory
│   │   └── server.ts          # Server bootstrap & graceful shutdown
│   └── tests/                 # unit/, integration/, e2e/ Jest + Supertest suites
└── documents/                 # Complete technical documentation & Mermaid diagrams
```

## 2. Backend MVC + Service-Repository Layering
1. **Routes (`src/routes/`)**: Define REST endpoints, attach authentication/RBAC/validation middleware, and annotate OpenAPI specs.
2. **Controllers (`src/controllers/`)**: Parse validated request data, call services, and serialize standard `{ success, message, data, meta }` responses via `sendSuccess`.
3. **Services (`src/services/`)**: Implement business rules, privacy checks, assisted-access attribution, double-entry/ledger math, ACID `prisma.$transaction` blocks, and audit logging.
4. **Repositories (`src/repositories/`)**: Encapsulate Prisma database queries and eager-loading projections.
5. **Models (`src/models/`)**: Define TypeScript DTOs and transform Decimal values cleanly.
6. **Middlewares (`src/middlewares/`)**: Handle JWT verification, session revocation checks, RBAC permissions, Zod schema validation, Multer receipt uploads, and centralized error formatting.
