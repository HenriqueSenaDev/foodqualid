-- RenameTable
ALTER TABLE "Company" RENAME TO "companies";

-- RenameConstraint
ALTER TABLE "companies" RENAME CONSTRAINT "Company_pkey" TO "companies_pkey";

-- RenameIndex
ALTER INDEX "Company_cnpj_key" RENAME TO "companies_cnpj_key";

-- RenameColumn
ALTER TABLE "companies" RENAME COLUMN "consultantId" TO "consultant_id";
ALTER TABLE "companies" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "companies" RENAME COLUMN "updatedAt" TO "updated_at";

-- RenameForeignKey
ALTER TABLE "companies" RENAME CONSTRAINT "Company_consultantId_fkey" TO "companies_consultant_id_fkey";

-- AlterTable
ALTER TABLE "companies" ADD COLUMN "address" TEXT;
ALTER TABLE "companies" ADD COLUMN "deleted_at" TIMESTAMP(3);

-- AddColumn
ALTER TABLE "companies" ADD COLUMN "owner_id" TEXT;

-- Backfill
UPDATE "companies" SET "owner_id" = "consultant_id" WHERE "owner_id" IS NULL;

-- AlterColumn
ALTER TABLE "companies" ALTER COLUMN "owner_id" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "companies" ADD CONSTRAINT "companies_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
