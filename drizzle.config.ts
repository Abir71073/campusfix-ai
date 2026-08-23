import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: "memory://", // not actually used by pglite directly in drizzle-kit easily unless supported, we'll push via code or ignore drizzle-kit and use db.execute
  }
});
