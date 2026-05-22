import { db } from "@ecommerce-platform/db";
import { searchIndexJobs, variantInventory, variants } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";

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
  const [job] = await db
    .insert(searchIndexJobs)
    .values({
      id: createId("sij"),
      jobType: "variant_reindex",
      relatedProductId: input.productId,
      relatedVariantId: input.variantId,
    })
    .returning();

  return job!;
}
