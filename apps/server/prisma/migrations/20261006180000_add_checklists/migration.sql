-- CreateEnum
CREATE TYPE "checklist_answer_type" AS ENUM ('COMPLIANT', 'NON_COMPLIANT', 'NOT_APPLICABLE');

-- CreateTable
CREATE TABLE "checklists" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "checklists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checklist_category_item_answers" (
    "id" UUID NOT NULL,
    "checklist_id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "type" "checklist_answer_type" NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "checklist_category_item_answers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "checklists_company_id_idx" ON "checklists"("company_id");

-- CreateIndex
CREATE INDEX "checklist_category_item_answers_item_id_idx" ON "checklist_category_item_answers"("item_id");

-- CreateIndex
CREATE UNIQUE INDEX "checklist_category_item_answers_checklist_id_item_id_key" ON "checklist_category_item_answers"("checklist_id", "item_id");

-- AddForeignKey
ALTER TABLE "checklists" ADD CONSTRAINT "checklists_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklist_category_item_answers" ADD CONSTRAINT "checklist_category_item_answers_checklist_id_fkey" FOREIGN KEY ("checklist_id") REFERENCES "checklists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklist_category_item_answers" ADD CONSTRAINT "checklist_category_item_answers_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "checklist_category_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

