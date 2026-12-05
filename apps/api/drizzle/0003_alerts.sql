CREATE TYPE "public"."ack_status" AS ENUM('SEEN', 'SAFE', 'HELP');--> statement-breakpoint
CREATE TYPE "public"."alert_kind" AS ENUM('CAMPUS', 'FACULTY', 'CLASS', 'AREA', 'PERSONAL', 'EMERGENCY');--> statement-breakpoint
CREATE TYPE "public"."alert_level" AS ENUM('CRITICAL', 'WARNING', 'INFO');--> statement-breakpoint
CREATE TABLE "alert_acks" (
	"alert_id" text NOT NULL,
	"user_id" text NOT NULL,
	"status" "ack_status" NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "alert_acks_alert_id_user_id_pk" PRIMARY KEY("alert_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "alerts" (
	"id" text PRIMARY KEY NOT NULL,
	"seq" serial NOT NULL,
	"kind" "alert_kind" NOT NULL,
	"level" "alert_level" NOT NULL,
	"area" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"incident_id" text,
	"require_ack" boolean DEFAULT false NOT NULL,
	"recipients" integer NOT NULL,
	"created_by" text NOT NULL,
	"confirmed_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "alerts_seq_unique" UNIQUE("seq")
);
--> statement-breakpoint
ALTER TABLE "alert_acks" ADD CONSTRAINT "alert_acks_alert_id_alerts_id_fk" FOREIGN KEY ("alert_id") REFERENCES "public"."alerts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alert_acks" ADD CONSTRAINT "alert_acks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_incident_id_incidents_id_fk" FOREIGN KEY ("incident_id") REFERENCES "public"."incidents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_confirmed_by_users_id_fk" FOREIGN KEY ("confirmed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "alerts_created_idx" ON "alerts" USING btree ("created_at");