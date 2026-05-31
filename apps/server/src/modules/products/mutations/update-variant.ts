import { db } from "@ecommerce-platform/db";
import { products, variantAttributeOverrides, variantAttributeValues, variants } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import { replaceBundleComponents } from "../../catalog/bundles";
import { replaceVariantPrices } from "../../catalog/variant-prices";
import { getProductByIdOrSlug } from "../queries/get-product-by-id-or-slug";
import type { updateVariantSchema } from "../routes/schemas";
import {
  createSearchJob,
  createId,
  ensureVariantSignatureAvailable,
  ensureVariantSkuAvailable,
  signatureFor,
} from "./helpers";
import { validateAttributeValues, type ValidatedAttributeValue } from "./attribute-values";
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

  const overrideValues = input.attributeOverrides
    ? (await validateAttributeValues(input.attributeOverrides, { sparse: true })).filter(
        (value): value is ValidatedAttributeValue => value !== null,
      )
    : undefined;

  const [productRow] = await db
    .select({ kind: products.kind })
    .from(products)
    .where(eq(products.id, existing.productId))
    .limit(1);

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
        isDefault: input.isDefault,
        attributeSignature: signature,
      })
      .where(eq(variants.id, variantId));

    if (input.attributes) {
      await tx
        .delete(variantAttributeValues)
        .where(eq(variantAttributeValues.variantId, variantId));
      if (input.attributes.length > 0) {
        await tx.insert(variantAttributeValues).values(
          input.attributes.map((attribute) => ({
            variantId,
            attributeId: attribute.attributeId,
            optionId: attribute.optionId,
          })),
        );
      }
    }

    if (overrideValues) {
      await tx
        .delete(variantAttributeOverrides)
        .where(eq(variantAttributeOverrides.variantId, variantId));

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
    }
  });

  if (productRow?.kind === "bundle" && input.bundleComponents !== undefined) {
    await replaceBundleComponents(variantId, input.bundleComponents);
  }

  if (input.prices !== undefined) {
    await replaceVariantPrices(variantId, input.prices);
  }

  await createSearchJob({
    jobType: "variant_reindex",
    relatedProductId: existing.productId,
    relatedVariantId: variantId,
  });

  return getProductByIdOrSlug(existing.productId);
}
