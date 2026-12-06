CREATE TYPE "public"."work_outcome" AS ENUM('FIXED', 'ON_HOLD', 'RETURNED');--> statement-breakpoint
CREATE TABLE "work_reports" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"incident_id" text NOT NULL,
	"technician_id" text NOT NULL,
	"outcome" "work_outcome" NOT NULL,
	"note" text NOT NULL,
	"materials" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"photos" integer DEFAULT 0 NOT NULL,
	"work_min" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "incident_status_events" ADD COLUMN "meta" jsonb;--> statement-breakpoint
ALTER TABLE "work_reports" ADD CONSTRAINT "work_reports_incident_id_incidents_id_fk" FOREIGN KEY ("incident_id") REFERENCES "public"."incidents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_reports" ADD CONSTRAINT "work_reports_technician_id_users_id_fk" FOREIGN KEY ("technician_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "work_reports_incident_idx" ON "work_reports" USING btree ("incident_id","created_at");