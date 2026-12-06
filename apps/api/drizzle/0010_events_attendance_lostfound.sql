CREATE TYPE "public"."attendance_record_status" AS ENUM('PRESENT', 'LATE', 'ABSENT', 'EXCUSED');--> statement-breakpoint
CREATE TYPE "public"."event_reg_status" AS ENUM('REGISTERED', 'WAITLIST', 'CHECKED_IN', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."event_type" AS ENUM('Workshop', 'Triển lãm', 'Hội thảo', 'Cuộc thi');--> statement-breakpoint
CREATE TYPE "public"."lost_found_kind" AS ENUM('FOUND', 'SEEKING');--> statement-breakpoint
CREATE TYPE "public"."lost_found_status" AS ENUM('KEEPING', 'SEEKING', 'RETURNED');--> statement-breakpoint
CREATE TABLE "attendance_records" (
	"session_id" text NOT NULL,
	"student_id" text NOT NULL,
	"status" "attendance_record_status" DEFAULT 'PRESENT' NOT NULL,
	"via" text DEFAULT 'QR' NOT NULL,
	"checked_in_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "attendance_records_session_id_student_id_pk" PRIMARY KEY("session_id","student_id")
);
--> statement-breakpoint
CREATE TABLE "attendance_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"seq" serial NOT NULL,
	"subject" text NOT NULL,
	"room_code" text NOT NULL,
	"lecturer_id" text NOT NULL,
	"session_date" text NOT NULL,
	"time_label" text NOT NULL,
	"total_students" integer DEFAULT 60 NOT NULL,
	"require_gps" boolean DEFAULT true NOT NULL,
	"secret" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "attendance_sessions_seq_unique" UNIQUE("seq")
);
--> statement-breakpoint
CREATE TABLE "event_registrations" (
	"event_id" text NOT NULL,
	"user_id" text NOT NULL,
	"status" "event_reg_status" DEFAULT 'REGISTERED' NOT NULL,
	"checked_in_at" timestamp with time zone,
	"rating" integer,
	"feedback" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "event_registrations_event_id_user_id_pk" PRIMARY KEY("event_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"type" "event_type" NOT NULL,
	"org" text NOT NULL,
	"title" text NOT NULL,
	"event_date" text NOT NULL,
	"time_label" text NOT NULL,
	"place" text NOT NULL,
	"place_note" text,
	"capacity" integer NOT NULL,
	"description" text NOT NULL,
	"status" text DEFAULT 'OPEN' NOT NULL,
	"ai_summary" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "lost_found_items" (
	"id" text PRIMARY KEY NOT NULL,
	"seq" serial NOT NULL,
	"kind" "lost_found_kind" NOT NULL,
	"title" text NOT NULL,
	"place" text NOT NULL,
	"description" text,
	"status" "lost_found_status" NOT NULL,
	"reporter_id" text NOT NULL,
	"resolved_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "lost_found_items_seq_unique" UNIQUE("seq")
);
--> statement-breakpoint
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_session_id_attendance_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."attendance_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD CONSTRAINT "attendance_sessions_room_code_rooms_code_fk" FOREIGN KEY ("room_code") REFERENCES "public"."rooms"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD CONSTRAINT "attendance_sessions_lecturer_id_users_id_fk" FOREIGN KEY ("lecturer_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lost_found_items" ADD CONSTRAINT "lost_found_items_reporter_id_users_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lost_found_items" ADD CONSTRAINT "lost_found_items_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lost_found_kind_idx" ON "lost_found_items" USING btree ("kind","status");