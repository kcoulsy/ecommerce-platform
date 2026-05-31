import Database from "better-sqlite3";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = resolve(__dirname, "../../../apps/server/sqlite.db");
const migrationsDir = resolve(__dirname, "../src/migrations");
const db = new Database(dbPath);

const missingFiles = [
  "0015_marketing_contacts.sql",
  "0016_catalog_extensions.sql",
  "0017_freezing_prodigy.sql",
];

const existingHashes = new Set(
  db.prepare("SELECT hash FROM __drizzle_migrations").all().map((r) => r.hash),
);
const maxCreatedAt =
  db.prepare("SELECT COALESCE(MAX(created_at), 0) AS value FROM __drizzle_migrations").get()
    .value ?? 0;

const insert = db.prepare(
  "INSERT INTO __drizzle_migrations(hash, created_at) VALUES (?, ?)",
);

let offset = 1;
for (const file of missingFiles) {
  const content = readFileSync(resolve(migrationsDir, file), "utf8");
  const hash = createHash("sha256").update(content).digest("hex");
  if (existingHashes.has(hash)) {
    console.log(`SKIP ${file} already recorded`);
    continue;
  }

  insert.run(hash, maxCreatedAt + offset);
  console.log(`INSERTED ${file} ${hash}`);
  offset += 1;
}

db.close();
