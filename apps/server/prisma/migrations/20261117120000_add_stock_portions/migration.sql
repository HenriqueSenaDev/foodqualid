-- CreateEnum
CREATE TYPE "stock_portion_status" AS ENUM ('AVAILABLE');

-- CreateTable
CREATE TABLE "stock_portions" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "lot_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "original_quantity" DECIMAL(12,2) NOT NULL,
    "available_quantity" DECIMAL(12,2) NOT NULL,
    "status" "stock_portion_status" NOT NULL DEFAULT 'AVAILABLE',
    "portioned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_portions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stock_portions_company_id_status_idx" ON "stock_portions"("company_id", "status");

-- CreateIndex
CREATE INDEX "stock_portions_lot_id_idx" ON "stock_portions"("lot_id");

-- CreateIndex
CREATE INDEX "stock_portions_product_id_idx" ON "stock_portions"("product_id");

-- AddForeignKey
ALTER TABLE "stock_portions" ADD CONSTRAINT "stock_portions_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_portions" ADD CONSTRAINT "stock_portions_lot_id_fkey" FOREIGN KEY ("lot_id") REFERENCES "stock_lots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_portions" ADD CONSTRAINT "stock_portions_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_portions" ADD CONSTRAINT "stock_portions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- AddCheckConstraint
ALTER TABLE "stock_lots" ADD CONSTRAINT "stock_lots_available_quantity_check" CHECK ("available_quantity" >= 0 AND "available_quantity" <= "original_quantity");

-- AddCheckConstraint
ALTER TABLE "stock_portions" ADD CONSTRAINT "stock_portions_quantity_check" CHECK ("original_quantity" > 0 AND "available_quantity" >= 0 AND "available_quantity" <= "original_quantity");
