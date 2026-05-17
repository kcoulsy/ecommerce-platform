import { db } from "@ecommerce-platform/db";
import { variantInventory, variants } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { updateVariantInventorySchema } from "../routes/schemas";
import { createSearchJob } from "./helpers";
import type { z } from "zod";

type UpdateVariantInventoryInput = z.infer<typeof updateVariantInventorySchema>;

export async function updateVariantInventory(
  variantId: string,
  input: UpdateVariantInventoryInput,
) {
  const [variant] = await db.select().from(variants).where(eq(variants.id, variantId)).limit(1);

  if (!variant) {
    throw notFound("VARIANT_NOT_FOUND", "Variant not found");
  }

  const [inventory] = await db
    .update(variantInventory)
    .set(input)
    .where(eq(variantInventory.variantId, variantId))
    .returning();

  if (!inventory) {
    throw notFound("VARIANT_INVENTORY_NOT_FOUND", "Variant inventory not found");
  }

  await createSearchJob({
    jobType: "variant_reindex",
    relatedProductId: variant.productId,
    relatedVariantId: variantId,
  });

  return inventory;
}
