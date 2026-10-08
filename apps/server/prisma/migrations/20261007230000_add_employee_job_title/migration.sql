-- Nullable for existing users and non-employee profiles. No fabricated backfill.
ALTER TABLE "users" ADD COLUMN "job_title" VARCHAR(120);
