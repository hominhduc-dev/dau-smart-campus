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
ALTER TABLE "push_subscriptions" ADD COLUMN "user_agent" text DEFAULT '' NOT NULL;