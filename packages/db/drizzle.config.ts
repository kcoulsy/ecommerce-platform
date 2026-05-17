import dotenv from "dotenv";
import { defineConfig } from "drizzle-kit";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config({
  path: "../../apps/server/.env",
});

const serverDir = fileURLToPath(new URL("../../apps/server/", import.meta.url));

function sqliteUrl(databaseUrl = "file:./sqlite.db") {
  if (!databaseUrl.startsWith("file:")) {
    return databaseUrl;
  }

  return `file:${resolve(serverDir, databaseUrl.slice("file:".length))}`;
}

export default defineConfig({
  schema: "./src/schema",
  out: "./src/migrations",
  dialect: "sqlite",
  dbCredentials: {
    url: sqliteUrl(process.env.DATABASE_URL),
  },
});
