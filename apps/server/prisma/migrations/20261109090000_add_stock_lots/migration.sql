CREATE TABLE "stock_lots" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "original_quantity" DECIMAL(12,2) NOT NULL,
    "available_quantity" DECIMAL(12,2) NOT NULL,
    "original_expiration_date" DATE NOT NULL,
    "validity_after_portioning_days" INTEGER,
    "validity_after_opening_days" INTEGER,
    "entered_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_lots_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "stock_lots_available_quantity_idx" ON "stock_lots"("available_quantity");
CREATE INDEX "stock_lots_company_id_original_expiration_date_idx" ON "stock_lots"("company_id", "original_expiration_date");
CREATE INDEX "stock_lots_product_id_idx" ON "stock_lots"("product_id");

ALTER TABLE "stock_lots" ADD CONSTRAINT "stock_lots_company_id_fkey"
  FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "stock_lots" ADD CONSTRAINT "stock_lots_product_id_fkey"
  FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "stock_lots" ADD CONSTRAINT "stock_lots_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
