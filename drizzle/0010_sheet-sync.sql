CREATE TABLE "sheet_import_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"spreadsheet_id" text,
	"started_by" text NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	"status" text NOT NULL,
	"summary" jsonb,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "sheet_match_decisions" (
	"id" text PRIMARY KEY NOT NULL,
	"sheet_name" text NOT NULL,
	"choice" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_by" text NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "sheet_import_runs_started" ON "sheet_import_runs" USING btree ("started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "sheet_import_runs_one_running" ON "sheet_import_runs" USING btree ("status") WHERE "sheet_import_runs"."status" = 'running';--> statement-breakpoint
CREATE UNIQUE INDEX "sheet_match_decisions_name_unique" ON "sheet_match_decisions" USING btree ("sheet_name");