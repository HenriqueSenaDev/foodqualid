-- CreateEnum
CREATE TYPE "monthly_report_status" AS ENUM ('SATISFACTORY', 'WARNING', 'POOR');

-- CreateTable
CREATE TABLE "monthly_reports" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "status" "monthly_report_status" NOT NULL,
    "company_id" UUID NOT NULL,
    "storage_file_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "monthly_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "monthly_reports_company_id_idx" ON "monthly_reports"("company_id");

-- CreateIndex
CREATE INDEX "monthly_reports_storage_file_id_idx" ON "monthly_reports"("storage_file_id");

-- AddForeignKey
ALTER TABLE "monthly_reports" ADD CONSTRAINT "monthly_reports_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "monthly_reports" ADD CONSTRAINT "monthly_reports_storage_file_id_fkey" FOREIGN KEY ("storage_file_id") REFERENCES "storage_files"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
