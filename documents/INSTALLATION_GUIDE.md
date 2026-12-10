# Installation & Setup Guide

## Prerequisites
- **Node.js** `>= 20.x` and **npm** `>= 10.x`
- **PostgreSQL** `>= 15` (verified on PostgreSQL 18.1)
- **Expo Go** on Android/iOS or Android Emulator

## 1. Backend Installation
```powershell
cd backend
npm install
copy .env.example .env
```

Edit `backend\.env` and configure your PostgreSQL password and secrets:
```env
DATABASE_URL="postgresql://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/family_expense_manager?schema=public"
JWT_ACCESS_SECRET=your-long-random-access-secret-at-least-32-chars
JWT_REFRESH_SECRET=your-long-random-refresh-secret-at-least-32-chars
SEED_ADMIN_EMAIL=admin@familyhousehold.local
SEED_ADMIN_PASSWORD=ChangeMe@12345
SEED_ADMIN_PIN=1234
```

## 2. Create PostgreSQL Database, Run Migrations & Seed
```powershell
psql -U postgres -c "CREATE DATABASE family_expense_manager;"
cd backend
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
```

## 3. Start Backend Server
```powershell
cd backend
npm run dev
```
- API available at `http://localhost:4000/api`
- Swagger UI available at `http://localhost:4000/api/docs`

## 4. Frontend Installation & Startup
```powershell
cd frontend
npm install --legacy-peer-deps
```
Set `EXPO_PUBLIC_API_URL` if running on a physical Android device over household Wi-Fi (for example `http://192.168.1.50:4000/api`), or use the default `http://10.0.2.2:4000/api` for Android Emulator:
```powershell
$env:EXPO_PUBLIC_API_URL="http://10.0.2.2:4000/api"
npx expo start
```
