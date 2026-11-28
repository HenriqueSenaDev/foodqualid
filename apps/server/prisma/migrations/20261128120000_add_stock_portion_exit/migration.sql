-- AlterEnum
ALTER TYPE "stock_portion_status" ADD VALUE 'CONSUMED';

-- AlterTable
ALTER TABLE "stock_portions" ADD COLUMN     "exited_at" TIMESTAMP(3),
ADD COLUMN     "exited_by_id" UUID;

-- AddForeignKey
ALTER TABLE "stock_portions" ADD CONSTRAINT "stock_portions_exited_by_id_fkey" FOREIGN KEY ("exited_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- AddCheckConstraint
ALTER TABLE "stock_portions" ADD CONSTRAINT "stock_portions_exit_check" CHECK (("exited_at" IS NULL) = ("exited_by_id" IS NULL));
