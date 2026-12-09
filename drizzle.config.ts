import { defineConfig } from "drizzle-kit";

// drizzle-kit reads the schema and writes SQL migrations into drizzle/; `pnpm db:migrate` applies them.
// Neon's pooled DATABASE_URL runs through PgBouncer, which schema changes can't use; prefer the direct one.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "" },
});
