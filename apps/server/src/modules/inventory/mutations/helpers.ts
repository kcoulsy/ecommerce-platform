import { db } from "@ecommerce-platform/db";
import { variantInventory, variants } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import { createSearchIndexJob } from "../../search/mutations/create-search-index-job";

export function createId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}

export async function assertVariantExists(variantId: string) {
  const [variant] = await db.select().from(variants).where(eq(variants.id, variantId)).limit(1);

  if (!variant) {
    throw notFound("VARIANT_NOT_FOUND", "Variant not found");
  }

  return variant;
}

export async function assertInventoryExists(variantId: string) {
  const [inventory] = await db
    .select()
    .from(variantInventory)
    .where(eq(variantInventory.variantId, variantId))
    .limit(1);

  if (!inventory) {
    throw notFound("VARIANT_INVENTORY_NOT_FOUND", "Variant inventory not found");
  }

  return inventory;
}

export async function enqueueVariantInventoryReindex(input: {
  productId: string;
  variantId: string;
}) {
  return createSearchIndexJob({
    jobType: "variant_reindex",
    relatedProductId: input.productId,
    relatedVariantId: input.variantId,
  });
}
