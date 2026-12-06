CREATE TABLE "attendance_class_stats" (
	"id" serial PRIMARY KEY NOT NULL,
	"class_name" text NOT NULL,
	"lecturer" text NOT NULL,
	"rate" integer NOT NULL,
	"absent_over_20" integer NOT NULL,
	"suspect_count" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendance_records" (
	"id" serial PRIMARY KEY NOT NULL,
	"subject" text NOT NULL,
	"time_range" text NOT NULL,
	"room_code" text NOT NULL,
	"attended" integer NOT NULL,
	"total" integer NOT NULL,
	"today_state" text,
	"checked_at" text
);
--> statement-breakpoint
CREATE TABLE "campus_events" (
	"slug" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"org" text NOT NULL,
	"day" text NOT NULL,
	"date" text NOT NULL,
	"date_long" text NOT NULL,
	"time" text NOT NULL,
	"title" text NOT NULL,
	"place" text NOT NULL,
	"place_note" text,
	"registered" integer DEFAULT 0 NOT NULL,
	"capacity" integer DEFAULT 60 NOT NULL,
	"state" text DEFAULT 'open' NOT NULL,
	"admin_state" text DEFAULT 'Mở đăng ký' NOT NULL,
	"checked_in" integer DEFAULT 0 NOT NULL,
	"feedback_count" integer DEFAULT 0 NOT NULL,
	"ai_summary" text DEFAULT '' NOT NULL,
	"desc" text DEFAULT '' NOT NULL,
	"scope" text DEFAULT 'Khoa Kiến trúc' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "device_loans" (
	"id" serial PRIMARY KEY NOT NULL,
	"room" text NOT NULL,
	"receive_at" text NOT NULL,
	"return_at" text NOT NULL,
	"items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"requester_name" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lost_found_items" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"place" text NOT NULL,
	"date_label" text NOT NULL,
	"poster" text NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "maintenance_plans" (
	"id" serial PRIMARY KEY NOT NULL,
	"equipment_group" text NOT NULL,
	"quantity" integer NOT NULL,
	"cycle" text NOT NULL,
	"next_date" text NOT NULL,
	"team" text NOT NULL,
	"progress_pct" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "maintenance_tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"day_label" text NOT NULL,
	"title" text NOT NULL,
	"assignee_label" text NOT NULL,
	"kind" text NOT NULL,
	"room_code" text NOT NULL,
	"device_name" text NOT NULL,
	"status" text DEFAULT 'in_progress' NOT NULL,
	"steps" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"note" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "room_bookings" (
	"id" text PRIMARY KEY NOT NULL,
	"resource_name" text NOT NULL,
	"resource_meta" text NOT NULL,
	"resource_kind" text NOT NULL,
	"day" integer NOT NULL,
	"slot" text NOT NULL,
	"time_range" text NOT NULL,
	"requester_name" text NOT NULL,
	"purpose" text NOT NULL,
	"people" integer DEFAULT 1 NOT NULL,
	"via" text DEFAULT 'Web' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"check_note" text DEFAULT 'Không trùng lịch' NOT NULL,
	"ok" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
