ALTER TYPE "public"."ai_source" ADD VALUE 'MANUAL';--> statement-breakpoint
ALTER TABLE "incidents" ADD COLUMN "classification_reviewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "incidents" ADD COLUMN "classification_reviewed_by" text;