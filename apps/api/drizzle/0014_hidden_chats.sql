CREATE TABLE "hidden_chats" (
	"user_id" text NOT NULL,
	"incident_id" text NOT NULL,
	"hidden_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hidden_chats_user_id_incident_id_pk" PRIMARY KEY("user_id","incident_id")
);
--> statement-breakpoint
ALTER TABLE "hidden_chats" ADD CONSTRAINT "hidden_chats_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hidden_chats" ADD CONSTRAINT "hidden_chats_incident_id_incidents_id_fk" FOREIGN KEY ("incident_id") REFERENCES "public"."incidents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "hidden_chats_user_idx" ON "hidden_chats" USING btree ("user_id");