-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "RoleCode" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'FAMILY_MEMBER');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'LOCKED');

-- CreateEnum
CREATE TYPE "EntryMode" AS ENUM ('SELF', 'ASSISTED');

-- CreateEnum
CREATE TYPE "CategoryScope" AS ENUM ('HOME', 'PERSONAL', 'BOTH');

-- CreateEnum
CREATE TYPE "PaymentType" AS ENUM ('CASH', 'UPI', 'BANK_ACCOUNT', 'DEBIT_CARD', 'CREDIT_CARD', 'OTHER');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'UPI', 'BANK_TRANSFER', 'DEBIT_CARD', 'CREDIT_CARD', 'OTHER');

-- CreateEnum
CREATE TYPE "DebtType" AS ENUM ('LENT', 'BORROWED');

-- CreateEnum
CREATE TYPE "DebtStatus" AS ENUM ('ACTIVE', 'PARTIALLY_PAID', 'COMPLETED', 'OVERDUE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "DebtParticipantRole" AS ENUM ('CREDITOR', 'DEBTOR', 'GUARANTOR');

-- CreateEnum
CREATE TYPE "CashWalletType" AS ENUM ('SHARED_HOUSEHOLD', 'INDIVIDUAL');

-- CreateEnum
CREATE TYPE "CashTransactionType" AS ENUM ('OPENING', 'ADDITION', 'WITHDRAWAL', 'EXPENSE', 'TRANSFER_IN', 'TRANSFER_OUT', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "AuditStatus" AS ENUM ('SUCCESS', 'FAILURE');

-- CreateEnum
CREATE TYPE "SubmissionStatus" AS ENUM ('PENDING', 'COMPLETED', 'NO_EXPENSES', 'NOT_APPLICABLE');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('EXPENSE_ADDED', 'DEBT_DUE', 'DEBT_REPAYMENT', 'MONTHLY_REMINDER', 'ASSISTED_ACCESS', 'SECURITY_ALERT', 'SYSTEM');

-- CreateTable
CREATE TABLE "households" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "family_pin_hash" VARCHAR(255),
    "currency" VARCHAR(10) NOT NULL DEFAULT 'INR',
    "timezone" VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "households_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" SERIAL NOT NULL,
    "code" "RoleCode" NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "description" VARCHAR(255),
    "is_system" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "module" VARCHAR(50) NOT NULL,
    "description" VARCHAR(255),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "id" SERIAL NOT NULL,
    "role_id" INTEGER NOT NULL,
    "permission_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "role_id" INTEGER NOT NULL,
    "full_name" VARCHAR(120) NOT NULL,
    "display_name" VARCHAR(60) NOT NULL,
    "email" VARCHAR(160),
    "phone" VARCHAR(30),
    "profile_image_url" VARCHAR(500),
    "avatar_color" VARCHAR(20) NOT NULL DEFAULT '#0D9488',
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "preferred_language" VARCHAR(10) NOT NULL DEFAULT 'en',
    "default_payment_source_id" INTEGER,
    "last_login_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_credentials" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "pin_hash" VARCHAR(255),
    "pin_length" INTEGER NOT NULL DEFAULT 4,
    "failed_attempts" INTEGER NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMPTZ,
    "pin_reset_required" BOOLEAN NOT NULL DEFAULT false,
    "last_password_change_at" TIMESTAMPTZ,
    "last_pin_change_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "user_credentials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_permissions" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "permission_id" INTEGER NOT NULL,
    "granted" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assisted_access_permissions" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "grantor_id" INTEGER NOT NULL,
    "grantee_id" INTEGER NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "can_add_home_expense" BOOLEAN NOT NULL DEFAULT true,
    "can_add_personal_expense" BOOLEAN NOT NULL DEFAULT false,
    "can_add_cash_transaction" BOOLEAN NOT NULL DEFAULT true,
    "can_add_debt" BOOLEAN NOT NULL DEFAULT false,
    "expires_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "assisted_access_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "token_hash" VARCHAR(255) NOT NULL,
    "family_id" VARCHAR(64) NOT NULL,
    "session_id" INTEGER,
    "is_revoked" BOOLEAN NOT NULL DEFAULT false,
    "revoked_at" TIMESTAMPTZ,
    "replaced_by_id" INTEGER,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "login_sessions" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "auth_method" VARCHAR(30) NOT NULL,
    "device_info" VARCHAR(255),
    "ip_address" VARCHAR(64),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_activity_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "revoked_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "login_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expense_categories" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "parent_id" INTEGER,
    "name" VARCHAR(80) NOT NULL,
    "name_gu" VARCHAR(120),
    "scope" "CategoryScope" NOT NULL DEFAULT 'HOME',
    "icon" VARCHAR(50) NOT NULL DEFAULT 'receipt',
    "color" VARCHAR(20) NOT NULL DEFAULT '#0D9488',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "field_schema" JSONB,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "expense_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_sources" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "owner_id" INTEGER,
    "nickname" VARCHAR(80) NOT NULL,
    "provider" VARCHAR(80) NOT NULL,
    "type" "PaymentType" NOT NULL,
    "last_four_digits" VARCHAR(4),
    "is_shared" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "payment_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "home_expenses" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "category_id" INTEGER NOT NULL,
    "subcategory_id" INTEGER,
    "payment_source_id" INTEGER,
    "payment_method" "PaymentMethod" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "description" VARCHAR(255) NOT NULL,
    "notes" TEXT,
    "custom_fields" JSONB,
    "expense_date" TIMESTAMPTZ NOT NULL,
    "account_owner_id" INTEGER NOT NULL,
    "actual_operator_id" INTEGER NOT NULL,
    "entry_mode" "EntryMode" NOT NULL DEFAULT 'SELF',
    "idempotency_key" VARCHAR(100),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMPTZ,
    "deleted_by_id" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "home_expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "personal_expenses" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "category_id" INTEGER NOT NULL,
    "subcategory_id" INTEGER,
    "payment_source_id" INTEGER,
    "payment_method" "PaymentMethod" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "description" VARCHAR(255) NOT NULL,
    "notes" TEXT,
    "custom_fields" JSONB,
    "expense_date" TIMESTAMPTZ NOT NULL,
    "is_private" BOOLEAN NOT NULL DEFAULT true,
    "account_owner_id" INTEGER NOT NULL,
    "actual_operator_id" INTEGER NOT NULL,
    "entry_mode" "EntryMode" NOT NULL DEFAULT 'SELF',
    "idempotency_key" VARCHAR(100),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMPTZ,
    "deleted_by_id" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "personal_expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expense_attachments" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "home_expense_id" INTEGER,
    "personal_expense_id" INTEGER,
    "file_name" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "file_size" INTEGER NOT NULL,
    "storage_path" VARCHAR(500) NOT NULL,
    "uploaded_by_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "expense_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "debts" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "type" "DebtType" NOT NULL,
    "counterparty_name" VARCHAR(120) NOT NULL,
    "counterparty_contact" VARCHAR(120),
    "original_amount" DECIMAL(14,2) NOT NULL,
    "outstanding_amount" DECIMAL(14,2) NOT NULL,
    "interest_rate" DECIMAL(5,2),
    "repayment_terms" VARCHAR(255),
    "purpose" VARCHAR(255) NOT NULL,
    "debt_date" TIMESTAMPTZ NOT NULL,
    "expected_repayment_date" TIMESTAMPTZ,
    "payment_method" "PaymentMethod" NOT NULL,
    "payment_source_id" INTEGER,
    "notes" TEXT,
    "status" "DebtStatus" NOT NULL DEFAULT 'ACTIVE',
    "account_owner_id" INTEGER NOT NULL,
    "actual_operator_id" INTEGER NOT NULL,
    "entry_mode" "EntryMode" NOT NULL DEFAULT 'SELF',
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMPTZ,
    "deleted_by_id" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "debts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "debt_repayments" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "debt_id" INTEGER NOT NULL,
    "principal_amount" DECIMAL(14,2) NOT NULL,
    "interest_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "total_amount" DECIMAL(14,2) NOT NULL,
    "repayment_date" TIMESTAMPTZ NOT NULL,
    "payment_method" "PaymentMethod" NOT NULL,
    "payment_source_id" INTEGER,
    "notes" TEXT,
    "account_owner_id" INTEGER NOT NULL,
    "actual_operator_id" INTEGER NOT NULL,
    "entry_mode" "EntryMode" NOT NULL DEFAULT 'SELF',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "debt_repayments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "debt_participants" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "debt_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "role" "DebtParticipantRole" NOT NULL,
    "share_amount" DECIMAL(14,2),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "debt_participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cash_wallets" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "owner_id" INTEGER,
    "name" VARCHAR(100) NOT NULL,
    "wallet_type" "CashWalletType" NOT NULL,
    "opening_balance" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "current_balance" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "cash_wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cash_transactions" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "wallet_id" INTEGER NOT NULL,
    "type" "CashTransactionType" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "signed_amount" DECIMAL(14,2) NOT NULL,
    "balance_after" DECIMAL(14,2) NOT NULL,
    "description" VARCHAR(255) NOT NULL,
    "transaction_date" TIMESTAMPTZ NOT NULL,
    "related_expense_id" INTEGER,
    "related_transfer_id" INTEGER,
    "account_owner_id" INTEGER NOT NULL,
    "actual_operator_id" INTEGER NOT NULL,
    "entry_mode" "EntryMode" NOT NULL DEFAULT 'SELF',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cash_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "financial_transfers" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "from_payment_source_id" INTEGER,
    "to_payment_source_id" INTEGER,
    "from_wallet_id" INTEGER,
    "to_wallet_id" INTEGER,
    "amount" DECIMAL(14,2) NOT NULL,
    "transfer_date" TIMESTAMPTZ NOT NULL,
    "description" VARCHAR(255) NOT NULL,
    "account_owner_id" INTEGER NOT NULL,
    "actual_operator_id" INTEGER NOT NULL,
    "entry_mode" "EntryMode" NOT NULL DEFAULT 'SELF',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "financial_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_logs" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "actor_id" INTEGER,
    "account_owner_id" INTEGER,
    "action_type" VARCHAR(60) NOT NULL,
    "module" VARCHAR(60) NOT NULL,
    "affected_record_id" VARCHAR(100),
    "previous_values" JSONB,
    "new_values" JSONB,
    "metadata" JSONB,
    "status" "AuditStatus" NOT NULL DEFAULT 'SUCCESS',
    "ip_address" VARCHAR(64),
    "user_agent" VARCHAR(255),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "monthly_submissions" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'PENDING',
    "confirmed_at" TIMESTAMPTZ,
    "notes" VARCHAR(255),
    "updated_by_id" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "monthly_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "message" TEXT NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "read_at" TIMESTAMPTZ,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_preferences" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "expense_alerts" BOOLEAN NOT NULL DEFAULT true,
    "debt_due_reminders" BOOLEAN NOT NULL DEFAULT true,
    "monthly_submission_alert" BOOLEAN NOT NULL DEFAULT true,
    "assisted_access_alerts" BOOLEAN NOT NULL DEFAULT true,
    "reminder_day_of_month" INTEGER NOT NULL DEFAULT 28,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "household_settings" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "admin_can_view_personal_expenses" BOOLEAN NOT NULL DEFAULT false,
    "members_can_view_household_cash" BOOLEAN NOT NULL DEFAULT true,
    "enable_individual_cash_wallets" BOOLEAN NOT NULL DEFAULT false,
    "require_receipt_above_amount" DECIMAL(14,2),
    "monthly_budget_limit" DECIMAL(14,2),
    "submission_reminder_day" INTEGER NOT NULL DEFAULT 28,
    "default_language" VARCHAR(10) NOT NULL DEFAULT 'en',
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "household_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application_settings" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "key" VARCHAR(100) NOT NULL,
    "value" JSONB NOT NULL,
    "description" VARCHAR(255),
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "application_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_code_key" ON "roles"("code");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_code_key" ON "permissions"("code");

-- CreateIndex
CREATE UNIQUE INDEX "role_permissions_role_id_permission_id_key" ON "role_permissions"("role_id", "permission_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_household_id_idx" ON "users"("household_id");

-- CreateIndex
CREATE INDEX "users_household_id_status_idx" ON "users"("household_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "user_credentials_user_id_key" ON "user_credentials"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_permissions_user_id_permission_id_key" ON "user_permissions"("user_id", "permission_id");

-- CreateIndex
CREATE INDEX "assisted_access_permissions_household_id_grantee_id_is_acti_idx" ON "assisted_access_permissions"("household_id", "grantee_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "assisted_access_permissions_household_id_grantee_id_owner_i_key" ON "assisted_access_permissions"("household_id", "grantee_id", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_is_revoked_idx" ON "refresh_tokens"("user_id", "is_revoked");

-- CreateIndex
CREATE INDEX "refresh_tokens_family_id_idx" ON "refresh_tokens"("family_id");

-- CreateIndex
CREATE INDEX "login_sessions_household_id_user_id_is_active_idx" ON "login_sessions"("household_id", "user_id", "is_active");

-- CreateIndex
CREATE INDEX "expense_categories_household_id_scope_is_active_is_archived_idx" ON "expense_categories"("household_id", "scope", "is_active", "is_archived");

-- CreateIndex
CREATE INDEX "expense_categories_household_id_parent_id_idx" ON "expense_categories"("household_id", "parent_id");

-- CreateIndex
CREATE UNIQUE INDEX "expense_categories_household_id_parent_id_name_scope_key" ON "expense_categories"("household_id", "parent_id", "name", "scope");

-- CreateIndex
CREATE INDEX "payment_sources_household_id_is_active_idx" ON "payment_sources"("household_id", "is_active");

-- CreateIndex
CREATE INDEX "payment_sources_household_id_owner_id_idx" ON "payment_sources"("household_id", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "home_expenses_idempotency_key_key" ON "home_expenses"("idempotency_key");

-- CreateIndex
CREATE INDEX "home_expenses_household_id_is_deleted_expense_date_idx" ON "home_expenses"("household_id", "is_deleted", "expense_date");

-- CreateIndex
CREATE INDEX "home_expenses_household_id_category_id_idx" ON "home_expenses"("household_id", "category_id");

-- CreateIndex
CREATE INDEX "home_expenses_household_id_account_owner_id_idx" ON "home_expenses"("household_id", "account_owner_id");

-- CreateIndex
CREATE INDEX "home_expenses_household_id_payment_source_id_idx" ON "home_expenses"("household_id", "payment_source_id");

-- CreateIndex
CREATE UNIQUE INDEX "personal_expenses_idempotency_key_key" ON "personal_expenses"("idempotency_key");

-- CreateIndex
CREATE INDEX "personal_expenses_household_id_account_owner_id_is_deleted__idx" ON "personal_expenses"("household_id", "account_owner_id", "is_deleted", "expense_date");

-- CreateIndex
CREATE INDEX "personal_expenses_household_id_category_id_idx" ON "personal_expenses"("household_id", "category_id");

-- CreateIndex
CREATE INDEX "expense_attachments_household_id_idx" ON "expense_attachments"("household_id");

-- CreateIndex
CREATE INDEX "debts_household_id_type_status_is_deleted_idx" ON "debts"("household_id", "type", "status", "is_deleted");

-- CreateIndex
CREATE INDEX "debts_household_id_expected_repayment_date_idx" ON "debts"("household_id", "expected_repayment_date");

-- CreateIndex
CREATE INDEX "debt_repayments_household_id_debt_id_repayment_date_idx" ON "debt_repayments"("household_id", "debt_id", "repayment_date");

-- CreateIndex
CREATE UNIQUE INDEX "debt_participants_debt_id_user_id_role_key" ON "debt_participants"("debt_id", "user_id", "role");

-- CreateIndex
CREATE INDEX "cash_wallets_household_id_wallet_type_is_active_idx" ON "cash_wallets"("household_id", "wallet_type", "is_active");

-- CreateIndex
CREATE INDEX "cash_transactions_household_id_wallet_id_transaction_date_idx" ON "cash_transactions"("household_id", "wallet_id", "transaction_date");

-- CreateIndex
CREATE INDEX "financial_transfers_household_id_transfer_date_idx" ON "financial_transfers"("household_id", "transfer_date");

-- CreateIndex
CREATE INDEX "activity_logs_household_id_created_at_idx" ON "activity_logs"("household_id", "created_at");

-- CreateIndex
CREATE INDEX "activity_logs_household_id_module_action_type_idx" ON "activity_logs"("household_id", "module", "action_type");

-- CreateIndex
CREATE INDEX "activity_logs_household_id_actor_id_idx" ON "activity_logs"("household_id", "actor_id");

-- CreateIndex
CREATE INDEX "monthly_submissions_household_id_year_month_idx" ON "monthly_submissions"("household_id", "year", "month");

-- CreateIndex
CREATE UNIQUE INDEX "monthly_submissions_household_id_user_id_year_month_key" ON "monthly_submissions"("household_id", "user_id", "year", "month");

-- CreateIndex
CREATE INDEX "notifications_household_id_user_id_is_read_idx" ON "notifications"("household_id", "user_id", "is_read");

-- CreateIndex
CREATE UNIQUE INDEX "notification_preferences_user_id_key" ON "notification_preferences"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "household_settings_household_id_key" ON "household_settings"("household_id");

-- CreateIndex
CREATE UNIQUE INDEX "application_settings_household_id_key_key" ON "application_settings"("household_id", "key");

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_default_payment_source_id_fkey" FOREIGN KEY ("default_payment_source_id") REFERENCES "payment_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_credentials" ADD CONSTRAINT "user_credentials_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_permissions" ADD CONSTRAINT "user_permissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_permissions" ADD CONSTRAINT "user_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assisted_access_permissions" ADD CONSTRAINT "assisted_access_permissions_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assisted_access_permissions" ADD CONSTRAINT "assisted_access_permissions_grantor_id_fkey" FOREIGN KEY ("grantor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assisted_access_permissions" ADD CONSTRAINT "assisted_access_permissions_grantee_id_fkey" FOREIGN KEY ("grantee_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assisted_access_permissions" ADD CONSTRAINT "assisted_access_permissions_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "login_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "login_sessions" ADD CONSTRAINT "login_sessions_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "login_sessions" ADD CONSTRAINT "login_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expense_categories" ADD CONSTRAINT "expense_categories_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expense_categories" ADD CONSTRAINT "expense_categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "expense_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_sources" ADD CONSTRAINT "payment_sources_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_sources" ADD CONSTRAINT "payment_sources_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_expenses" ADD CONSTRAINT "home_expenses_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_expenses" ADD CONSTRAINT "home_expenses_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "expense_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_expenses" ADD CONSTRAINT "home_expenses_subcategory_id_fkey" FOREIGN KEY ("subcategory_id") REFERENCES "expense_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_expenses" ADD CONSTRAINT "home_expenses_payment_source_id_fkey" FOREIGN KEY ("payment_source_id") REFERENCES "payment_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_expenses" ADD CONSTRAINT "home_expenses_account_owner_id_fkey" FOREIGN KEY ("account_owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_expenses" ADD CONSTRAINT "home_expenses_actual_operator_id_fkey" FOREIGN KEY ("actual_operator_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_expenses" ADD CONSTRAINT "home_expenses_deleted_by_id_fkey" FOREIGN KEY ("deleted_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_expenses" ADD CONSTRAINT "personal_expenses_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_expenses" ADD CONSTRAINT "personal_expenses_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "expense_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_expenses" ADD CONSTRAINT "personal_expenses_subcategory_id_fkey" FOREIGN KEY ("subcategory_id") REFERENCES "expense_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_expenses" ADD CONSTRAINT "personal_expenses_payment_source_id_fkey" FOREIGN KEY ("payment_source_id") REFERENCES "payment_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_expenses" ADD CONSTRAINT "personal_expenses_account_owner_id_fkey" FOREIGN KEY ("account_owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_expenses" ADD CONSTRAINT "personal_expenses_actual_operator_id_fkey" FOREIGN KEY ("actual_operator_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_expenses" ADD CONSTRAINT "personal_expenses_deleted_by_id_fkey" FOREIGN KEY ("deleted_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expense_attachments" ADD CONSTRAINT "expense_attachments_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expense_attachments" ADD CONSTRAINT "expense_attachments_home_expense_id_fkey" FOREIGN KEY ("home_expense_id") REFERENCES "home_expenses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expense_attachments" ADD CONSTRAINT "expense_attachments_personal_expense_id_fkey" FOREIGN KEY ("personal_expense_id") REFERENCES "personal_expenses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expense_attachments" ADD CONSTRAINT "expense_attachments_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debts" ADD CONSTRAINT "debts_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debts" ADD CONSTRAINT "debts_payment_source_id_fkey" FOREIGN KEY ("payment_source_id") REFERENCES "payment_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debts" ADD CONSTRAINT "debts_account_owner_id_fkey" FOREIGN KEY ("account_owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debts" ADD CONSTRAINT "debts_actual_operator_id_fkey" FOREIGN KEY ("actual_operator_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debts" ADD CONSTRAINT "debts_deleted_by_id_fkey" FOREIGN KEY ("deleted_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debt_repayments" ADD CONSTRAINT "debt_repayments_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debt_repayments" ADD CONSTRAINT "debt_repayments_debt_id_fkey" FOREIGN KEY ("debt_id") REFERENCES "debts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debt_repayments" ADD CONSTRAINT "debt_repayments_payment_source_id_fkey" FOREIGN KEY ("payment_source_id") REFERENCES "payment_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debt_repayments" ADD CONSTRAINT "debt_repayments_account_owner_id_fkey" FOREIGN KEY ("account_owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debt_repayments" ADD CONSTRAINT "debt_repayments_actual_operator_id_fkey" FOREIGN KEY ("actual_operator_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debt_participants" ADD CONSTRAINT "debt_participants_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debt_participants" ADD CONSTRAINT "debt_participants_debt_id_fkey" FOREIGN KEY ("debt_id") REFERENCES "debts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debt_participants" ADD CONSTRAINT "debt_participants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_wallets" ADD CONSTRAINT "cash_wallets_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_wallets" ADD CONSTRAINT "cash_wallets_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_transactions" ADD CONSTRAINT "cash_transactions_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_transactions" ADD CONSTRAINT "cash_transactions_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "cash_wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_transactions" ADD CONSTRAINT "cash_transactions_related_transfer_id_fkey" FOREIGN KEY ("related_transfer_id") REFERENCES "financial_transfers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_transactions" ADD CONSTRAINT "cash_transactions_account_owner_id_fkey" FOREIGN KEY ("account_owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_transactions" ADD CONSTRAINT "cash_transactions_actual_operator_id_fkey" FOREIGN KEY ("actual_operator_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transfers" ADD CONSTRAINT "financial_transfers_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transfers" ADD CONSTRAINT "financial_transfers_from_payment_source_id_fkey" FOREIGN KEY ("from_payment_source_id") REFERENCES "payment_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transfers" ADD CONSTRAINT "financial_transfers_to_payment_source_id_fkey" FOREIGN KEY ("to_payment_source_id") REFERENCES "payment_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transfers" ADD CONSTRAINT "financial_transfers_from_wallet_id_fkey" FOREIGN KEY ("from_wallet_id") REFERENCES "cash_wallets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transfers" ADD CONSTRAINT "financial_transfers_to_wallet_id_fkey" FOREIGN KEY ("to_wallet_id") REFERENCES "cash_wallets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transfers" ADD CONSTRAINT "financial_transfers_account_owner_id_fkey" FOREIGN KEY ("account_owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transfers" ADD CONSTRAINT "financial_transfers_actual_operator_id_fkey" FOREIGN KEY ("actual_operator_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_account_owner_id_fkey" FOREIGN KEY ("account_owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "monthly_submissions" ADD CONSTRAINT "monthly_submissions_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "monthly_submissions" ADD CONSTRAINT "monthly_submissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "monthly_submissions" ADD CONSTRAINT "monthly_submissions_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "household_settings" ADD CONSTRAINT "household_settings_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_settings" ADD CONSTRAINT "application_settings_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

