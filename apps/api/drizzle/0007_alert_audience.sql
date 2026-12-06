ALTER TABLE "alerts" ADD COLUMN "audience_ids" text[];--> statement-breakpoint
ALTER TABLE "alerts" ADD COLUMN "target" jsonb;