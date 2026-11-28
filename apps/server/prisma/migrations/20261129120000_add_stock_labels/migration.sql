-- CreateEnum
CREATE TYPE "stock_label_source" AS ENUM ('PORTIONING', 'OPENING');

-- CreateTable
CREATE TABLE "stock_labels" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "source" "stock_label_source" NOT NULL,
    "portion_id" UUID,
    "lot_exit_id" UUID,
    "lot_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "quantity" DECIMAL(12,2) NOT NULL,
    "operation_at" TIMESTAMP(3) NOT NULL,
    "original_expiration_date" DATE NOT NULL,
    "validity_days" INTEGER,
    "new_expiration_date" DATE,
    "opening_validity_days" INTEGER,
    "copies" INTEGER NOT NULL,
    "responsible_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_labels_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "stock_labels_portion_id_key" ON "stock_labels"("portion_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_labels_lot_exit_id_key" ON "stock_labels"("lot_exit_id");

-- CreateIndex
CREATE INDEX "stock_labels_company_id_created_at_idx" ON "stock_labels"("company_id", "created_at");

-- CreateIndex
CREATE INDEX "stock_labels_lot_id_idx" ON "stock_labels"("lot_id");

-- CreateIndex
CREATE INDEX "stock_labels_product_id_idx" ON "stock_labels"("product_id");

-- AddForeignKey
ALTER TABLE "stock_labels" ADD CONSTRAINT "stock_labels_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_labels" ADD CONSTRAINT "stock_labels_portion_id_fkey" FOREIGN KEY ("portion_id") REFERENCES "stock_portions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_labels" ADD CONSTRAINT "stock_labels_lot_exit_id_fkey" FOREIGN KEY ("lot_exit_id") REFERENCES "stock_lot_exits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_labels" ADD CONSTRAINT "stock_labels_lot_id_fkey" FOREIGN KEY ("lot_id") REFERENCES "stock_lots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_labels" ADD CONSTRAINT "stock_labels_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_labels" ADD CONSTRAINT "stock_labels_responsible_id_fkey" FOREIGN KEY ("responsible_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_labels" ADD CONSTRAINT "stock_labels_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- AddCheckConstraint
ALTER TABLE "stock_labels" ADD CONSTRAINT "stock_labels_source_operation_check" CHECK (
    ("source" = 'PORTIONING' AND "portion_id" IS NOT NULL AND "lot_exit_id" IS NULL)
    OR ("source" = 'OPENING' AND "lot_exit_id" IS NOT NULL AND "portion_id" IS NULL)
);

-- AddCheckConstraint
ALTER TABLE "stock_labels" ADD CONSTRAINT "stock_labels_values_check" CHECK (
    "quantity" > 0
    AND "copies" BETWEEN 1 AND 50
    AND ("validity_days" IS NULL OR "validity_days" >= 0)
    AND ("validity_days" IS NULL) = ("new_expiration_date" IS NULL)
);
