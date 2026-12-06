CREATE TYPE "public"."booking_status" AS ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."booking_target_type" AS ENUM('ROOM', 'EQUIPMENT');--> statement-breakpoint
CREATE TYPE "public"."maint_kind" AS ENUM('dien', 'lanh', 'av', 'pccc', 'it');--> statement-breakpoint
CREATE TYPE "public"."maint_task_status" AS ENUM('SCHEDULED', 'IN_PROGRESS', 'DONE', 'SKIPPED');--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" text PRIMARY KEY NOT NULL,
	"seq" serial NOT NULL,
	"target_type" "booking_target_type" NOT NULL,
	"room_code" text,
	"equipment_code" text,
	"requester_id" text NOT NULL,
	"date" text NOT NULL,
	"start_min" integer NOT NULL,
	"end_min" integer NOT NULL,
	"purpose" text NOT NULL,
	"attendees" integer DEFAULT 1 NOT NULL,
	"via" text DEFAULT 'Web' NOT NULL,
	"status" "booking_status" DEFAULT 'PENDING' NOT NULL,
	"reviewed_by" text,
	"reject_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookings_seq_unique" UNIQUE("seq")
);
--> statement-breakpoint
CREATE TABLE "maintenance_plans" (
	"id" text PRIMARY KEY NOT NULL,
	"group_name" text NOT NULL,
	"kind" "maint_kind" NOT NULL,
	"device_count" integer DEFAULT 1 NOT NULL,
	"cycle_days" integer NOT NULL,
	"cycle_label" text NOT NULL,
	"next_date" text NOT NULL,
	"assignee_team" text NOT NULL,
	"progress_pct" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "maintenance_tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"seq" serial NOT NULL,
	"plan_id" text,
	"title" text NOT NULL,
	"kind" "maint_kind" NOT NULL,
	"scheduled_date" text NOT NULL,
	"scheduled_time" text DEFAULT '08:00' NOT NULL,
	"assignee_team" text NOT NULL,
	"room_code" text,
	"equipment_code" text,
	"status" "maint_task_status" DEFAULT 'SCHEDULED' NOT NULL,
	"source" text DEFAULT 'MANUAL' NOT NULL,
	"notes" text,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "maintenance_tasks_seq_unique" UNIQUE("seq")
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_room_code_rooms_code_fk" FOREIGN KEY ("room_code") REFERENCES "public"."rooms"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_equipment_code_equipment_code_fk" FOREIGN KEY ("equipment_code") REFERENCES "public"."equipment"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_requester_id_users_id_fk" FOREIGN KEY ("requester_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_tasks" ADD CONSTRAINT "maintenance_tasks_plan_id_maintenance_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."maintenance_plans"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_tasks" ADD CONSTRAINT "maintenance_tasks_room_code_rooms_code_fk" FOREIGN KEY ("room_code") REFERENCES "public"."rooms"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_tasks" ADD CONSTRAINT "maintenance_tasks_equipment_code_equipment_code_fk" FOREIGN KEY ("equipment_code") REFERENCES "public"."equipment"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bookings_date_status_idx" ON "bookings" USING btree ("date","status");--> statement-breakpoint
CREATE INDEX "bookings_requester_idx" ON "bookings" USING btree ("requester_id");--> statement-breakpoint
CREATE INDEX "maint_tasks_date_idx" ON "maintenance_tasks" USING btree ("scheduled_date");--> statement-breakpoint
CREATE INDEX "maint_tasks_plan_idx" ON "maintenance_tasks" USING btree ("plan_id");