import { db } from "@ecommerce-platform/db";
import { variantAttributeValues, variantInventory, variants } from "@ecommerce-platform/db/schema";
import { getProductByIdOrSlug } from "../queries/get-product-by-id-or-slug";
import type { createVariantSchema } from "../routes/schemas";
import {
  assertProductExists,
  createId,
  createSearchJob,
  ensureVariantSignatureAvailable,
  ensureVariantSkuAvailable,
  signatureFor,
} from "./helpers";
import type { z } from "zod";

type CreateVariantInput = z.infer<typeof createVariantSchema>;

export async function createVariant(productId: string, input: CreateVariantInput) {
  await assertProductExists(productId);
  await ensureVariantSkuAvailable(input.sku);

  const signature = signatureFor(input.attributes);
  await ensureVariantSignatureAvailable(productId, signature);

  const variantId = createId("var");

  await db.transaction(async (tx) => {
    await tx.insert(variants).values({
      id: variantId,
      productId,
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
    });

    await tx.insert(variantInventory).values({
      variantId,
      quantityOnHand: input.inventory.quantityOnHand,
      quantityReserved: input.inventory.quantityReserved,
      inventoryPolicy: input.inventory.inventoryPolicy,
      lowStockThreshold: input.inventory.lowStockThreshold,
    });

    await tx.insert(variantAttributeValues).values(
      input.attributes.map((attribute) => ({
        variantId,
        attributeId: attribute.attributeId,
        optionId: attribute.optionId,
      })),
    );
  });

  await createSearchJob({
    jobType: "variant_reindex",
    relatedProductId: productId,
    relatedVariantId: variantId,
  });

  return getProductByIdOrSlug(productId);
}
