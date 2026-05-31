import Database from "better-sqlite3";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = resolve(__dirname, "../../../apps/server/sqlite.db");
const db = new Database(dbPath);

const tableInfo = db.prepare("PRAGMA table_info('__drizzle_migrations')").all();
const latestRows = db
  .prepare("SELECT * FROM __drizzle_migrations ORDER BY created_at DESC LIMIT 10")
  .all();

console.log("table_info", JSON.stringify(tableInfo, null, 2));
console.log("latest_rows", JSON.stringify(latestRows, null, 2));

db.close();
