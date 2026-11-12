ALTER TABLE "projects" ADD COLUMN "source" text DEFAULT 'mock' NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "notion_page_id" text;--> statement-breakpoint
-- Rows already linked from a Notion import become Notion-sourced (Ask provenance).
UPDATE "projects" AS p
SET "source" = 'notion', "notion_page_id" = i."notion_page_id"
FROM "notion_import_items" AS i
WHERE i."project_id" = p."id" AND i."project_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "projects_notion_page_unique" ON "projects" USING btree ("notion_page_id");--> statement-breakpoint
CREATE INDEX "projects_source" ON "projects" USING btree ("source");