import { db } from "@ecommerce-platform/db";
import { attributes } from "@ecommerce-platform/db/schema";
import { asc } from "drizzle-orm";

export async function listAttributes() {
  return db.select().from(attributes).orderBy(asc(attributes.name));
}
