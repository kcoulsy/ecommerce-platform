import { db } from "@ecommerce-platform/db";
import { attributeOptions } from "@ecommerce-platform/db/schema";
import { asc, eq } from "drizzle-orm";

export async function listAttributeOptions(attributeId: string) {
  return db
    .select()
    .from(attributeOptions)
    .where(eq(attributeOptions.attributeId, attributeId))
    .orderBy(asc(attributeOptions.sortOrder), asc(attributeOptions.name));
}
