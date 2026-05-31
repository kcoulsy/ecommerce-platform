import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = resolve(__dirname, "../../../apps/server/sqlite.db");
const migrationsFolder = resolve(__dirname, "../src/migrations");

const sqlite = new Database(dbPath);
const db = drizzle(sqlite);

try {
  migrate(db, { migrationsFolder });
  console.log("Migration completed successfully.");
} catch (error) {
  console.error("Migration failed with error:");
  console.error(error);
  process.exitCode = 1;
} finally {
  sqlite.close();
}
