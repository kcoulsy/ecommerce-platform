import { db } from "@ecommerce-platform/db";
import { productMedia, products } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import { getProductByIdOrSlug } from "../queries/get-product-by-id-or-slug";
import type { updateProductSchema } from "../routes/schemas";
import { replaceProductAssignments } from "./assignments";
import { createId, createSearchJob, ensureProductSlugAvailable } from "./helpers";
import type { z } from "zod";

type UpdateProductInput = z.infer<typeof updateProductSchema>;

export async function updateProduct(productId: string, input: UpdateProductInput) {
  const [existing] = await db.select().from(products).where(eq(products.id, productId)).limit(1);

  if (!existing) {
    throw notFound("PRODUCT_NOT_FOUND", "Product not found");
  }

  if (input.slug && input.slug !== existing.slug) {
    await ensureProductSlugAvailable(input.slug, productId);
  }

  await db.transaction(async (tx) => {
    await tx
      .update(products)
      .set({
        name: input.name,
        slug: input.slug,
        description: input.description,
        status: input.status,
        seoTitle: input.seoTitle,
        seoDescription: input.seoDescription,
      })
      .where(eq(products.id, productId));

    if (input.media) {
      await tx.delete(productMedia).where(eq(productMedia.productId, productId));

      if (input.media.length > 0) {
        await tx.insert(productMedia).values(
          input.media.map((media) => ({
            id: createId("media"),
            productId,
            url: media.url,
            alt: media.alt,
            sortOrder: media.sortOrder,
          })),
        );
      }
    }

    await replaceProductAssignments(tx, productId, input);
  });

  await createSearchJob({
    jobType: "product_reindex",
    relatedProductId: productId,
  });

  return getProductByIdOrSlug(productId);
}
