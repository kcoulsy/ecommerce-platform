import Database from "better-sqlite3";
import { resolve } from "node:path";

const dbPath = resolve("../../apps/server/sqlite.db");
const db = new Database(dbPath);

try {
  const rows = db
    .prepare("SELECT * FROM __drizzle_migrations ORDER BY created_at")
    .all();
  console.log("Applied migrations:", JSON.stringify(rows, null, 2));
} catch (e) {
  console.error("Migrations table:", e.message);
}

const tables = db
  .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
  .all();
console.log(
  "Tables:",
  tables.map((r) => r.name).join(", "),
);

db.close();
