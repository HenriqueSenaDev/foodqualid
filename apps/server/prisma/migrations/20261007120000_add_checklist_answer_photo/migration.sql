-- AlterTable
ALTER TABLE "checklist_category_item_answers" ADD COLUMN "storage_file_id" UUID;

-- CreateIndex
CREATE INDEX "checklist_category_item_answers_storage_file_id_idx" ON "checklist_category_item_answers"("storage_file_id");

-- AddForeignKey
ALTER TABLE "checklist_category_item_answers" ADD CONSTRAINT "checklist_category_item_answers_storage_file_id_fkey" FOREIGN KEY ("storage_file_id") REFERENCES "storage_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
