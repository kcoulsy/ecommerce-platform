import { db } from "@ecommerce-platform/db";
import {
  variantAttributeOverrides,
  variantAttributeValues,
  variantInventory,
  variants,
} from "@ecommerce-platform/db/schema";
import { replaceBundleComponents } from "../../catalog/bundles";
import { replaceVariantPrices } from "../../catalog/variant-prices";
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
import { validateAttributeValues, type ValidatedAttributeValue } from "./attribute-values";
import type { z } from "zod";

type CreateVariantInput = z.infer<typeof createVariantSchema>;

export async function createVariant(productId: string, input: CreateVariantInput) {
  await assertProductExists(productId);
  await ensureVariantSkuAvailable(input.sku);

  const signature = signatureFor(input.attributes);
  await ensureVariantSignatureAvailable(productId, signature);
  const overrideValues = (
    await validateAttributeValues(input.attributeOverrides, { sparse: true })
  ).filter((value): value is ValidatedAttributeValue => value !== null);

  const variantId = createId("var");

  const product = await getProductByIdOrSlug(productId);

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
      isDefault: input.isDefault,
      attributeSignature: signature,
    });

    await tx.insert(variantInventory).values({
      variantId,
      quantityOnHand: input.inventory.quantityOnHand,
      quantityReserved: input.inventory.quantityReserved,
      inventoryPolicy: input.inventory.inventoryPolicy,
      lowStockThreshold: input.inventory.lowStockThreshold,
    });

    if (input.attributes.length > 0) {
      await tx.insert(variantAttributeValues).values(
        input.attributes.map((attribute) => ({
          variantId,
          attributeId: attribute.attributeId,
          optionId: attribute.optionId,
        })),
      );
    }

    if (overrideValues.length > 0) {
      await tx.insert(variantAttributeOverrides).values(
        overrideValues.map((value, sortOrder) => ({
          id: createId("vao"),
          variantId,
          attributeId: value.attributeId,
          textValue: value.textValue,
          numberValue: value.numberValue,
          booleanValue: value.booleanValue,
          optionId: value.optionId,
          sortOrder: value.sortOrder ?? sortOrder,
        })),
      );
    }
  });

  if (product.kind === "bundle" && input.bundleComponents?.length) {
    await replaceBundleComponents(variantId, input.bundleComponents);
  }

  if (input.prices !== undefined) {
    await replaceVariantPrices(variantId, input.prices);
  }

  await createSearchJob({
    jobType: "variant_reindex",
    relatedProductId: productId,
    relatedVariantId: variantId,
  });

  return getProductByIdOrSlug(productId);
}
