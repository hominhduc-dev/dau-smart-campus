ALTER TABLE "attendance_records" ADD COLUMN "lat" double precision;--> statement-breakpoint
ALTER TABLE "attendance_records" ADD COLUMN "lng" double precision;--> statement-breakpoint
ALTER TABLE "attendance_records" ADD COLUMN "distance_m" integer;--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD COLUMN "anchor_lat" double precision;--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD COLUMN "anchor_lng" double precision;--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD COLUMN "radius_m" integer DEFAULT 50 NOT NULL;