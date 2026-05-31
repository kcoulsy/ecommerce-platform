import Database from "better-sqlite3";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const filename = process.argv[2];

if (!filename) {
  console.error("Usage: node scripts/try-migration-file.mjs <file.sql>");
  process.exit(1);
}

const dbPath = resolve(__dirname, "../../../apps/server/sqlite.db");
const sqlPath = resolve(__dirname, "../src/migrations", filename);

const db = new Database(dbPath);
const sql = readFileSync(sqlPath, "utf8");
const statements = sql
  .split(/--> statement-breakpoint\n?/)
  .map((s) => s.trim())
  .filter(Boolean);

for (const [i, statement] of statements.entries()) {
  try {
    db.exec(statement);
    console.log(`OK ${i + 1}/${statements.length}`);
  } catch (e) {
    console.error(`FAIL ${i + 1}/${statements.length}: ${e.message}`);
    break;
  }
}

db.close();
