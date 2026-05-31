import Database from "better-sqlite3";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = resolve(__dirname, "../../../apps/server/sqlite.db");
const migrationsDir = resolve(__dirname, "../src/migrations");
const db = new Database(dbPath);

const applied = new Set(
  db.prepare("SELECT hash FROM __drizzle_migrations").all().map((r) => r.hash),
);

const files = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .sort();

for (const file of files) {
  const fullPath = resolve(migrationsDir, file);
  const content = readFileSync(fullPath, "utf8");
  const hash = createHash("sha256").update(content).digest("hex");
  const status = applied.has(hash) ? "APPLIED" : "MISSING";
  console.log(`${status} ${file} ${hash}`);
}

db.close();
