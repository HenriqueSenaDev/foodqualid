-- CreateTable
CREATE TABLE "stock_lot_exits" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "lot_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "quantity" DECIMAL(12,2) NOT NULL,
    "remaining_quantity" DECIMAL(12,2) NOT NULL,
    "exited_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_lot_exits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stock_lot_exits_company_id_exited_at_idx" ON "stock_lot_exits"("company_id", "exited_at");

-- CreateIndex
CREATE INDEX "stock_lot_exits_lot_id_idx" ON "stock_lot_exits"("lot_id");

-- CreateIndex
CREATE INDEX "stock_lot_exits_product_id_idx" ON "stock_lot_exits"("product_id");

-- AddForeignKey
ALTER TABLE "stock_lot_exits" ADD CONSTRAINT "stock_lot_exits_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_lot_exits" ADD CONSTRAINT "stock_lot_exits_lot_id_fkey" FOREIGN KEY ("lot_id") REFERENCES "stock_lots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_lot_exits" ADD CONSTRAINT "stock_lot_exits_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_lot_exits" ADD CONSTRAINT "stock_lot_exits_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- AddCheckConstraint
ALTER TABLE "stock_lot_exits" ADD CONSTRAINT "stock_lot_exits_quantity_check" CHECK ("quantity" > 0 AND "remaining_quantity" >= 0);
