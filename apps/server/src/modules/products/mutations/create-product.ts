import { db } from "@ecommerce-platform/db";
import { productMedia, products } from "@ecommerce-platform/db/schema";
import { getProductByIdOrSlug } from "../queries/get-product-by-id-or-slug";
import type { createProductSchema } from "../routes/schemas";
import { replaceProductAssignments } from "./assignments";
import { createId, createSearchJob, ensureProductSlugAvailable } from "./helpers";
import type { z } from "zod";

type CreateProductInput = z.infer<typeof createProductSchema>;

export async function createProduct(input: CreateProductInput) {
  await ensureProductSlugAvailable(input.slug);

  const productId = createId("prod");

  await db.transaction(async (tx) => {
    await tx.insert(products).values({
      id: productId,
      name: input.name,
      slug: input.slug,
      description: input.description,
      status: input.status,
      seoTitle: input.seoTitle,
      seoDescription: input.seoDescription,
    });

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

    await replaceProductAssignments(tx, productId, input);
  });

  await createSearchJob({
    jobType: "product_reindex",
    relatedProductId: productId,
  });

  return getProductByIdOrSlug(productId);
}
