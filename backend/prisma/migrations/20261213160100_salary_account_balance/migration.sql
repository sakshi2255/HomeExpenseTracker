-- AlterTable
ALTER TABLE "payment_sources" ADD COLUMN     "current_balance" DECIMAL(14,2) NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "salaries" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "payment_source_id" INTEGER NOT NULL,
    "title" VARCHAR(120) NOT NULL DEFAULT 'Monthly Salary',
    "amount" DECIMAL(14,2) NOT NULL,
    "credit_day" INTEGER,
    "notes" VARCHAR(500),
    "last_credited_at" TIMESTAMPTZ,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "salaries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "salary_credits" (
    "id" SERIAL NOT NULL,
    "household_id" INTEGER NOT NULL,
    "salary_id" INTEGER,
    "user_id" INTEGER NOT NULL,
    "actual_operator_id" INTEGER NOT NULL,
    "payment_source_id" INTEGER NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "credited_date" TIMESTAMPTZ NOT NULL,
    "notes" VARCHAR(500),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "salary_credits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "salaries_household_id_user_id_is_active_idx" ON "salaries"("household_id", "user_id", "is_active");

-- CreateIndex
CREATE INDEX "salary_credits_household_id_user_id_credited_date_idx" ON "salary_credits"("household_id", "user_id", "credited_date");

-- AddForeignKey
ALTER TABLE "salaries" ADD CONSTRAINT "salaries_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salaries" ADD CONSTRAINT "salaries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salaries" ADD CONSTRAINT "salaries_payment_source_id_fkey" FOREIGN KEY ("payment_source_id") REFERENCES "payment_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salary_credits" ADD CONSTRAINT "salary_credits_household_id_fkey" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salary_credits" ADD CONSTRAINT "salary_credits_salary_id_fkey" FOREIGN KEY ("salary_id") REFERENCES "salaries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salary_credits" ADD CONSTRAINT "salary_credits_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salary_credits" ADD CONSTRAINT "salary_credits_actual_operator_id_fkey" FOREIGN KEY ("actual_operator_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salary_credits" ADD CONSTRAINT "salary_credits_payment_source_id_fkey" FOREIGN KEY ("payment_source_id") REFERENCES "payment_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
