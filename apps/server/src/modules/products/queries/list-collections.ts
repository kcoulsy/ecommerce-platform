import { db } from "@ecommerce-platform/db";
import { collections } from "@ecommerce-platform/db/schema";
import { asc, eq } from "drizzle-orm";

export async function listCollections(options: { storefrontOnly?: boolean } = {}) {
  return db
    .select()
    .from(collections)
    .where(options.storefrontOnly ? eq(collections.active, true) : undefined)
    .orderBy(asc(collections.sortOrder), asc(collections.name));
}
