import { db } from "@ecommerce-platform/db";
import { variants } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import { getProductByIdOrSlug } from "../queries/get-product-by-id-or-slug";
import { createSearchJob } from "./helpers";

export async function deactivateVariant(variantId: string) {
  const [variant] = await db
    .update(variants)
    .set({ active: false })
    .where(eq(variants.id, variantId))
    .returning();

  if (!variant) {
    throw notFound("VARIANT_NOT_FOUND", "Variant not found");
  }

  await createSearchJob({
    jobType: "remove_variant",
    relatedProductId: variant.productId,
    relatedVariantId: variantId,
  });

  return getProductByIdOrSlug(variant.productId);
}
