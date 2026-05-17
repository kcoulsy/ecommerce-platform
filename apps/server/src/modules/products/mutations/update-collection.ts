import { db } from "@ecommerce-platform/db";
import { collections } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { upsertCollectionSchema } from "../routes/schemas";
import { replaceCollectionProducts } from "./assignments";
import { createSearchJob, ensureCollectionSlugAvailable } from "./helpers";
import type { z } from "zod";

type UpsertCollectionInput = z.infer<typeof upsertCollectionSchema>;

export async function updateCollection(collectionId: string, input: UpsertCollectionInput) {
  await ensureCollectionSlugAvailable(input.slug, collectionId);

  await db.transaction(async (tx) => {
    const [collection] = await tx
      .update(collections)
      .set({
        name: input.name,
        slug: input.slug,
        description: input.description,
        sortOrder: input.sortOrder,
        active: input.active,
      })
      .where(eq(collections.id, collectionId))
      .returning();

    if (!collection) {
      throw notFound("COLLECTION_NOT_FOUND", "Collection not found");
    }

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
