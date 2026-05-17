import { db } from "@ecommerce-platform/db";
import { variantAttributeValues, variantInventory, variants } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import { getProductByIdOrSlug } from "../queries/get-product-by-id-or-slug";
import type { updateVariantSchema } from "../routes/schemas";
import {
  createSearchJob,
  ensureVariantSignatureAvailable,
  ensureVariantSkuAvailable,
  signatureFor,
} from "./helpers";
import type { z } from "zod";

type UpdateVariantInput = z.infer<typeof updateVariantSchema>;

export async function updateVariant(variantId: string, input: UpdateVariantInput) {
  const [existing] = await db.select().from(variants).where(eq(variants.id, variantId)).limit(1);

  if (!existing) {
    throw notFound("VARIANT_NOT_FOUND", "Variant not found");
  }

  if (input.sku && input.sku !== existing.sku) {
    await ensureVariantSkuAvailable(input.sku, variantId);
  }

  const signature = input.attributes ? signatureFor(input.attributes) : existing.attributeSignature;

  if (signature !== existing.attributeSignature) {
    await ensureVariantSignatureAvailable(existing.productId, signature, variantId);
  }

  await db.transaction(async (tx) => {
    await tx
      .update(variants)
      .set({
        sku: input.sku,
        price: input.price,
        compareAtPrice: input.compareAtPrice,
        currency: input.currency,
        inventoryPolicy: input.inventoryPolicy,
        weightGrams: input.weightGrams,
        dimensions: input.dimensions,
        mediaUrl: input.mediaUrl,
        active: input.active,
        attributeSignature: signature,
      })
      .where(eq(variants.id, variantId));

    if (input.attributes) {
      await tx
        .delete(variantAttributeValues)
        .where(eq(variantAttributeValues.variantId, variantId));
      await tx.insert(variantAttributeValues).values(
        input.attributes.map((attribute) => ({
          variantId,
          attributeId: attribute.attributeId,
          optionId: attribute.optionId,
        })),
      );
    }

    if (input.inventory) {
      await tx
        .update(variantInventory)
        .set({
          quantityOnHand: input.inventory.quantityOnHand,
          quantityReserved: input.inventory.quantityReserved,
          inventoryPolicy: input.inventory.inventoryPolicy,
          lowStockThreshold: input.inventory.lowStockThreshold,
        })
        .where(eq(variantInventory.variantId, variantId));
    }
  });

  await createSearchJob({
    jobType: "variant_reindex",
    relatedProductId: existing.productId,
    relatedVariantId: variantId,
  });

  return getProductByIdOrSlug(existing.productId);
}
