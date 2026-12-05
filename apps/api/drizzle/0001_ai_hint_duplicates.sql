ALTER TABLE "incidents" ADD COLUMN "ai_hint" text;--> statement-breakpoint
ALTER TABLE "incidents" ADD COLUMN "duplicates" integer DEFAULT 0 NOT NULL;