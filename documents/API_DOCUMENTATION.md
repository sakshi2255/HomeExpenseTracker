# REST API Documentation

Base URL: `http://localhost:4000/api`
Interactive Swagger UI: `http://localhost:4000/api/docs`
OpenAPI JSON Spec: `http://localhost:4000/api/docs.json`

## Standard Response Envelope
- **Success**: `{ "success": true, "message": "...", "data": ..., "meta": { ... } }`
- **Error**: `{ "success": false, "error": { "code": "...", "message": "...", "details": ... } }`

## Endpoints Summary

### Health & Docs
- `GET /api/health` – Server health check
- `GET /api/docs` – Swagger UI

### Authentication (`/api/auth`)
- `GET /api/auth/profiles` – List selectable household member cards (Public)
- `POST /api/auth/login` – Password authentication (`userId` or `email` + `password`)
- `POST /api/auth/pin-login` – 4/6-digit PIN authentication (`userId` + `pin`)
- `POST /api/auth/refresh` – Refresh token rotation
- `POST /api/auth/logout` – Revoke active session and refresh tokens
- `POST /api/auth/assisted-access` – Switch session into auditable assisted mode (`accountOwnerId`, `reason`)
- `POST /api/auth/end-assisted-access` – Return to `SELF` mode
- `POST /api/auth/reset-pin` – Self or admin PIN reset
- `GET /api/auth/me` – Current authenticated operator, account owner, permissions, and household settings

### Members (`/api/members`)
- `GET /api/members` – List household members
- `POST /api/members` – Admin: create member
- `GET /api/members/:id` – Get member details & permissions
- `PUT /api/members/:id` – Admin: update member profile/role
- `PATCH /api/members/:id/status` – Admin: activate/deactivate/unlock member
- `PUT /api/members/:id/permissions` – Admin: override user permissions
- `GET /api/members/:id/assisted-access` & `POST /api/members/:id/assisted-access` – Manage assisted-access grants
- `PUT /api/members/me/profile` – Update own display name, phone, avatar color, language

### Categories (`/api/categories`) & Payment Sources (`/api/payment-sources`)
- `GET/POST /api/categories`, `PUT /api/categories/:id`, `PATCH /api/categories/:id/status`, `DELETE /api/categories/:id`
- `GET/POST /api/payment-sources`, `PUT /api/payment-sources/:id`, `DELETE /api/payment-sources/:id`

### Home & Personal Expenses
- `GET/POST /api/home-expenses`, `GET/PUT/DELETE /api/home-expenses/:id`, `POST /api/home-expenses/:id/attachments`
- `GET/POST /api/personal-expenses`, `GET/PUT/DELETE /api/personal-expenses/:id`, `POST /api/personal-expenses/:id/attachments`

### Debt Management (`/api/debts`)
- `GET/POST /api/debts`, `GET/PUT/DELETE /api/debts/:id`
- `POST /api/debts/:id/repayments`, `GET /api/debts/:id/repayments`

### Cash Management (`/api/cash`)
- `GET /api/cash`, `GET /api/cash/balance`, `GET /api/cash/transactions`
- `POST /api/cash/wallets`, `POST /api/cash/transactions`, `POST /api/cash/transfers`

### Reports & Exports (`/api/reports`)
- `GET /api/reports/dashboard`
- `GET /api/reports/monthly`, `/category`, `/member`, `/payment-source`, `/debt`
- `GET /api/reports/export?format=pdf|xlsx|csv&reportType=...`

### Administration, Notifications & Settings
- `GET /api/admin/dashboard`, `/activity-logs`, `/activity-logs/:id`, `/members`, `/member-activity`
- `GET /api/admin/submissions`, `POST /api/admin/submissions/confirm`
- `GET/PUT /api/settings/household`, `GET /api/settings/backup`
- `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PUT /api/notifications/preferences`
