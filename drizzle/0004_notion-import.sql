CREATE TABLE "notion_connections" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"workspace_name" text,
	"workspace_icon" text,
	"bot_id" text NOT NULL,
	"access_token_encrypted" text,
	"refresh_token_encrypted" text,
	"connected_by" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"updated_by" text NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notion_import_items" (
	"id" text PRIMARY KEY NOT NULL,
	"notion_page_id" text NOT NULL,
	"notion_url" text NOT NULL,
	"title" text NOT NULL,
	"properties" jsonb NOT NULL,
	"content_markdown" text NOT NULL,
	"content_truncated" boolean DEFAULT false NOT NULL,
	"notion_last_edited_at" timestamp with time zone NOT NULL,
	"status" text NOT NULL,
	"reason" text,
	"notes" jsonb,
	"project_id" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_by" text NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notion_connections" ADD CONSTRAINT "notion_connections_connected_by_users_id_fk" FOREIGN KEY ("connected_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notion_import_items" ADD CONSTRAINT "notion_import_items_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "notion_connections_workspace_unique" ON "notion_connections" USING btree ("workspace_id");--> statement-breakpoint
CREATE UNIQUE INDEX "notion_import_items_page_unique" ON "notion_import_items" USING btree ("notion_page_id");--> statement-breakpoint
CREATE INDEX "notion_import_items_project" ON "notion_import_items" USING btree ("project_id");