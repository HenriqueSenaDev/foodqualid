-- CreateEnum
CREATE TYPE "training_status" AS ENUM ('SCHEDULED', 'COMPLETED');

-- CreateTable
CREATE TABLE "trainings" (
    "id" UUID NOT NULL,
    "title" VARCHAR(100) NOT NULL,
    "scheduled_date" DATE NOT NULL,
    "realized_date" DATE,
    "status" "training_status" NOT NULL DEFAULT 'SCHEDULED',
    "company_id" UUID NOT NULL,
    "storage_file_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "trainings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_participants" (
    "id" UUID NOT NULL,
    "training_id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "comment" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_participants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "trainings_company_id_idx" ON "trainings"("company_id");

-- CreateIndex
CREATE INDEX "trainings_scheduled_date_idx" ON "trainings"("scheduled_date");

-- CreateIndex
CREATE INDEX "trainings_status_idx" ON "trainings"("status");

-- CreateIndex
CREATE INDEX "trainings_deleted_at_idx" ON "trainings"("deleted_at");

-- CreateIndex
CREATE INDEX "trainings_storage_file_id_idx" ON "trainings"("storage_file_id");

-- CreateIndex
CREATE INDEX "training_participants_employee_id_idx" ON "training_participants"("employee_id");

-- CreateIndex
CREATE UNIQUE INDEX "training_participants_training_id_employee_id_key" ON "training_participants"("training_id", "employee_id");

-- AddForeignKey
ALTER TABLE "trainings" ADD CONSTRAINT "trainings_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trainings" ADD CONSTRAINT "trainings_storage_file_id_fkey" FOREIGN KEY ("storage_file_id") REFERENCES "storage_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_participants" ADD CONSTRAINT "training_participants_training_id_fkey" FOREIGN KEY ("training_id") REFERENCES "trainings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_participants" ADD CONSTRAINT "training_participants_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateFunction
CREATE FUNCTION "ensure_training_participant_is_company_employee"() RETURNS TRIGGER AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM "users" AS u
        JOIN "trainings" AS t ON t."id" = NEW."training_id"
        WHERE u."id" = NEW."employee_id"
          AND u."role" = 'EMPLOYEE'
          AND u."company_id" = t."company_id"
    ) THEN
        RAISE EXCEPTION 'training participant must be an employee of the training company'
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- CreateTrigger
CREATE TRIGGER "training_participants_company_employee_check"
BEFORE INSERT OR UPDATE OF "training_id", "employee_id" ON "training_participants"
FOR EACH ROW EXECUTE FUNCTION "ensure_training_participant_is_company_employee"();
