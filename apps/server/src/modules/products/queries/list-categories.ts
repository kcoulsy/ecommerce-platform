import { db } from "@ecommerce-platform/db";
import { categories } from "@ecommerce-platform/db/schema";
import { asc, eq } from "drizzle-orm";

export async function listCategories(options: { storefrontOnly?: boolean } = {}) {
  return db
    .select()
    .from(categories)
    .where(options.storefrontOnly ? eq(categories.active, true) : undefined)
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}
