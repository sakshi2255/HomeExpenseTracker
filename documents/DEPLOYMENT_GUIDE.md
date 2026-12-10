# Deployment & Troubleshooting Guide

## 1. Private Household Deployment
1. Run PostgreSQL on a home server, local PC, or private VPS with firewall restricted to your household LAN / VPN.
2. Build the backend production bundle:
   ```powershell
   cd backend
   npm run build
   npx prisma migrate deploy
   npm start
   ```
3. Build an Android APK privately using Expo EAS (`eas build -p android --profile preview`) or run locally on household devices via Expo Go pointing `EXPO_PUBLIC_API_URL` to your local server IP.

## 2. Troubleshooting
- **`fe_sendauth: no password supplied` / `P1000`**: Set your PostgreSQL user password in `backend/.env` (`DATABASE_URL`).
- **`Cannot reach the Family Expense server` on Android phone**: Replace `10.0.2.2` with your host PC's LAN IP (e.g., `http://192.168.1.25:4000/api`) and allow port `4000` in Windows Defender Firewall.
- **`Account is temporarily locked`**: Wait for `LOCKOUT_DURATION_MINUTES` or ask an Administrator to unlock/reset the member PIN in Member Management.
- **`Archived or inactive categories cannot be used`**: Select an active category or ask an Administrator to reactivate the category.
