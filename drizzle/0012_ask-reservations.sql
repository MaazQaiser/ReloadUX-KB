CREATE TABLE "ask_reservations" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "ask_reservations_user_at" ON "ask_reservations" USING btree ("user_id","at");