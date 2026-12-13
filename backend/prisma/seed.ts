import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, RoleCode } from '@prisma/client';

const prisma = new PrismaClient();

const PERMISSIONS = [
  { code: 'home_expenses:read', module: 'home_expenses', description: 'View household expenses' },
  { code: 'home_expenses:write', module: 'home_expenses', description: 'Create and edit household expenses' },
  { code: 'home_expenses:delete', module: 'home_expenses', description: 'Soft-delete household expenses' },
  { code: 'personal_expenses:read', module: 'personal_expenses', description: 'View own personal expenses' },
  { code: 'personal_expenses:write', module: 'personal_expenses', description: 'Create and edit own personal expenses' },
  { code: 'personal_expenses:delete', module: 'personal_expenses', description: 'Soft-delete own personal expenses' },
  { code: 'debts:read', module: 'debts', description: 'View debt records' },
  { code: 'debts:write', module: 'debts', description: 'Create debts and repayments' },
  { code: 'debts:delete', module: 'debts', description: 'Soft-delete debt records' },
  { code: 'cash:read', module: 'cash', description: 'View cash wallets and transactions' },
  { code: 'cash:write', module: 'cash', description: 'Record cash transactions and transfers' },
  { code: 'payment_sources:read', module: 'payment_sources', description: 'View payment sources' },
  { code: 'payment_sources:write', module: 'payment_sources', description: 'Manage payment sources' },
  { code: 'categories:read', module: 'categories', description: 'View expense categories' },
  { code: 'categories:manage', module: 'categories', description: 'Create, edit, archive categories' },
  { code: 'members:read', module: 'members', description: 'View household members' },
  { code: 'members:manage', module: 'members', description: 'Create, edit, deactivate members' },
  { code: 'reports:read', module: 'reports', description: 'View dynamic reports' },
  { code: 'reports:export', module: 'reports', description: 'Export reports to PDF/Excel/CSV' },
  { code: 'admin:dashboard', module: 'admin', description: 'Access administrator dashboard' },
  { code: 'admin:audit_logs', module: 'admin', description: 'View activity audit logs' },
  { code: 'settings:manage', module: 'settings', description: 'Manage household and app settings' },
  { code: 'assisted_access:use', module: 'assisted_access', description: 'Perform assisted entry when granted' },
  { code: 'salaries:read', module: 'salaries', description: 'View own salary setups and credit history' },
  { code: 'salaries:write', module: 'salaries', description: 'Manage and credit salary to UPI/Bank account' },
];

async function main() {
  console.log('Initializing system roles, permissions, and fixed administrator credentials...');

  // 1. Structural System Roles (Required by RBAC foreign keys)
  const roleDefinitions = [
    { code: RoleCode.SUPER_ADMIN, name: 'Super Administrator', description: 'Full system & household security control' },
    { code: RoleCode.ADMIN, name: 'Administrator', description: 'Household administrator with management & audit access' },
    { code: RoleCode.FAMILY_MEMBER, name: 'Family Member', description: 'Standard household member' },
  ];

  const roles: Record<RoleCode, { id: number }> = {} as Record<RoleCode, { id: number }>;
  for (const r of roleDefinitions) {
    const upserted = await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description },
      create: r,
    });
    roles[r.code] = upserted;
  }

  // 2. Structural System Permissions & Role-Permission Mappings
  const permRecords: Record<string, number> = {};
  for (const p of PERMISSIONS) {
    const upserted = await prisma.permission.upsert({
      where: { code: p.code },
      update: { module: p.module, description: p.description },
      create: p,
    });
    permRecords[p.code] = upserted.id;
  }

  const memberPermissionCodes = [
    'home_expenses:read',
    'home_expenses:write',
    'home_expenses:delete',
    'personal_expenses:read',
    'personal_expenses:write',
    'personal_expenses:delete',
    'debts:read',
    'debts:write',
    'debts:delete',
    'cash:read',
    'cash:write',
    'payment_sources:read',
    'payment_sources:write',
    'categories:read',
    'categories:manage',
    'members:read',
    'members:manage',
    'reports:read',
    'reports:export',
    'assisted_access:use',
    'salaries:read',
    'salaries:write',
  ];

  for (const code of Object.keys(permRecords)) {
    for (const rc of [RoleCode.SUPER_ADMIN, RoleCode.ADMIN]) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: roles[rc].id, permissionId: permRecords[code] } },
        update: {},
        create: { roleId: roles[rc].id, permissionId: permRecords[code] },
      });
    }
    if (memberPermissionCodes.includes(code)) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: roles[RoleCode.FAMILY_MEMBER].id,
            permissionId: permRecords[code],
          },
        },
        update: {},
        create: {
          roleId: roles[RoleCode.FAMILY_MEMBER].id,
          permissionId: permRecords[code],
        },
      });
    }
  }

  // 3. Seed ONLY the Fixed Administrator Credentials (No demo households, categories, wallets, or members)
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const adminPin = process.env.SEED_ADMIN_PIN?.trim() || undefined;

  if (!adminEmail || !adminPassword) {
    throw new Error(
      'SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set in backend/.env before seeding.',
    );
  }

  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
    include: { credentials: true },
  });
  if (existingAdmin) {
    if (adminPin && existingAdmin.credentials && !existingAdmin.credentials.pinHash) {
      const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 12);
      const pinHash = await bcrypt.hash(adminPin, saltRounds);
      await prisma.userCredential.update({
        where: { userId: existingAdmin.id },
        data: { pinHash, pinLength: adminPin.length, lastPinChangeAt: new Date() },
      });
      console.log(`Initialized PIN for fixed administrator (${adminEmail}).`);
    } else {
      console.log(`Fixed administrator account already exists (${adminEmail}). Skipping creation.`);
    }
    return;
  }

  const householdName = process.env.SEED_HOUSEHOLD_NAME || 'System Administration';
  const household = await prisma.household.create({
    data: {
      name: householdName,
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      householdSettings: {
        create: {
          adminCanViewPersonalExpenses: false,
          membersCanViewHouseholdCash: true,
          enableIndividualCashWallets: false,
          submissionReminderDay: 28,
          defaultLanguage: 'en',
        },
      },
    },
  });

  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 12);
  const passwordHash = await bcrypt.hash(adminPassword, saltRounds);
  const pinHash = adminPin ? await bcrypt.hash(adminPin, saltRounds) : null;

  const adminUser = await prisma.user.create({
    data: {
      householdId: household.id,
      roleId: roles[RoleCode.SUPER_ADMIN].id,
      fullName: 'System Administrator',
      displayName: 'Admin',
      email: adminEmail,
      avatarColor: '#0F172A',
      preferredLanguage: 'en',
      credentials: {
        create: {
          passwordHash,
          pinHash,
          pinLength: adminPin ? adminPin.length : 4,
          lastPasswordChangeAt: new Date(),
          ...(pinHash ? { lastPinChangeAt: new Date() } : {}),
        },
      },
      notificationPreference: {
        create: {
          householdId: household.id,
        },
      },
    },
  });

  await prisma.activityLog.create({
    data: {
      householdId: household.id,
      actorId: adminUser.id,
      accountOwnerId: adminUser.id,
      actionType: 'ADMIN_INITIALIZED',
      module: 'SYSTEM',
      affectedRecordId: String(adminUser.id),
      newValues: { email: adminEmail, role: RoleCode.SUPER_ADMIN },
    },
  });

  console.log(`Fixed administrator credentials created: ${adminEmail}`);
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
