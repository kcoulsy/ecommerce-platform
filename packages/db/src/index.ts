import { env } from "@ecommerce-platform/env/server";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import * as schema from "./schema";

const serverDir = fileURLToPath(new URL("../../../apps/server/", import.meta.url));

function sqlitePath(databaseUrl: string) {
  if (!databaseUrl.startsWith("file:")) {
    return databaseUrl;
  }

  const path = databaseUrl.slice("file:".length);
  return resolve(serverDir, path);
}

export function createDb() {
  return drizzle(sqlitePath(env.DATABASE_URL), { schema });
}

export const db = createDb();
