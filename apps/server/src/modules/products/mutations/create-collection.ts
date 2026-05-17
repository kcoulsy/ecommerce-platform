import { db } from "@ecommerce-platform/db";
import { collections } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { upsertCollectionSchema } from "../routes/schemas";
import { replaceCollectionProducts } from "./assignments";
import { createId, createSearchJob, ensureCollectionSlugAvailable } from "./helpers";
import type { z } from "zod";

type UpsertCollectionInput = z.infer<typeof upsertCollectionSchema>;

export async function createCollection(input: UpsertCollectionInput) {
  await ensureCollectionSlugAvailable(input.slug);
  const collectionId = createId("col");

  await db.transaction(async (tx) => {
    await tx.insert(collections).values({
      id: collectionId,
      name: input.name,
      slug: input.slug,
      description: input.description,
      sortOrder: input.sortOrder,
      active: input.active,
    });

    await replaceCollectionProducts(tx, collectionId, input.productIds);
  });

  await createSearchJob({
    jobType: "product_reindex",
  });

  const [collection] = await db
    .select()
    .from(collections)
    .where(eq(collections.id, collectionId))
    .limit(1);

  if (!collection) {
    throw notFound("COLLECTION_NOT_FOUND", "Collection not found");
  }

  return collection;
}
