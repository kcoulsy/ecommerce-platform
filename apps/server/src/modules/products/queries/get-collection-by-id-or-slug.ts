import { db } from "@ecommerce-platform/db";
import { collections } from "@ecommerce-platform/db/schema";
import { and, eq, or } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";

export async function getCollectionByIdOrSlug(
  idOrSlug: string,
  options: { storefrontOnly?: boolean } = {},
) {
  const conditions = [or(eq(collections.id, idOrSlug), eq(collections.slug, idOrSlug))];

  if (options.storefrontOnly) {
    conditions.push(eq(collections.active, true));
  }

  const [collection] = await db
    .select()
    .from(collections)
    .where(and(...conditions))
    .limit(1);

  if (!collection) {
    throw notFound("COLLECTION_NOT_FOUND", "Collection not found");
  }

  return collection;
}
