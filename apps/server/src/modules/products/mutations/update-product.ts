import { db } from "@ecommerce-platform/db";
import {
  productMedia,
  productTypes,
  products,
  variantAttributeOverrides,
  variantAttributeValues,
  variantInventory,
  variants,
} from "@ecommerce-platform/db/schema";
import { and, eq } from "drizzle-orm";
import { conflict, notFound } from "../../../lib/api-error";
import { getProductByIdOrSlug } from "../queries/get-product-by-id-or-slug";
import type { updateProductSchema } from "../routes/schemas";
import { replaceProductAssignments } from "./assignments";
import {
  createId,
  createSearchJob,
  ensureProductSlugAvailable,
  ensureVariantSignatureAvailable,
  ensureVariantSkuAvailable,
  signatureFor,
} from "./helpers";
import { replaceBundleComponents } from "../../catalog/bundles";
import { replaceDigitalAssets } from "../../catalog/digital-entitlements";
import { normalizeProductMetadata } from "../../catalog/product-metadata";
import { replaceVariantPrices } from "../../catalog/variant-prices";
import { validateAttributeValues, type ValidatedAttributeValue } from "./attribute-values";
import type { z } from "zod";

type UpdateProductInput = z.infer<typeof updateProductSchema>;
type ProductVariantInput = NonNullable<UpdateProductInput["variants"]>[number];

export async function updateProduct(productId: string, input: UpdateProductInput) {
  const [existing] = await db.select().from(products).where(eq(products.id, productId)).limit(1);

  if (!existing) {
    throw notFound("PRODUCT_NOT_FOUND", "Product not found");
  }

  if (input.slug && input.slug !== existing.slug) {
    await ensureProductSlugAvailable(input.slug, productId);
  }
  await assertProductType(input.productTypeId);

  const preparedVariants = input.variants ? await prepareVariants(productId, input.variants) : undefined;
  const metadata =
    input.kind !== undefined ||
    input.requiresShipping !== undefined ||
    input.trackInventory !== undefined
      ? normalizeProductMetadata({
          kind: (input.kind ?? existing.kind) as "physical" | "digital" | "service" | "bundle",
          requiresShipping: input.requiresShipping ?? existing.requiresShipping,
          trackInventory: input.trackInventory ?? existing.trackInventory,
        })
      : null;
  const updatedVariants: { variantId: string; prepared: NonNullable<typeof preparedVariants>[number] }[] =
    [];

  await db.transaction(async (tx) => {
    await tx
      .update(products)
      .set({
        name: input.name,
        slug: input.slug,
        description: input.description,
        productTypeId: input.productTypeId,
        kind: metadata?.kind ?? input.kind,
        requiresShipping: metadata?.requiresShipping ?? input.requiresShipping,
        trackInventory: metadata?.trackInventory ?? input.trackInventory,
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

    if (preparedVariants) {
      for (const prepared of preparedVariants) {
        const variantId = prepared.existingId ?? createId("var");
        updatedVariants.push({ variantId, prepared });

        if (prepared.existingId) {
          await tx
            .update(variants)
            .set({
              sku: prepared.input.sku,
              price: prepared.input.price,
              compareAtPrice: prepared.input.compareAtPrice,
              currency: prepared.input.currency,
              inventoryPolicy: prepared.input.inventoryPolicy,
              weightGrams: prepared.input.weightGrams,
              dimensions: prepared.input.dimensions,
              mediaUrl: prepared.input.mediaUrl,
              active: prepared.input.active,
              isDefault: prepared.input.isDefault,
              attributeSignature: prepared.signature,
            })
            .where(eq(variants.id, variantId));
        } else {
          await tx.insert(variants).values({
            id: variantId,
            productId,
            sku: prepared.input.sku,
            price: prepared.input.price,
            compareAtPrice: prepared.input.compareAtPrice,
            currency: prepared.input.currency,
            inventoryPolicy: prepared.input.inventoryPolicy,
            weightGrams: prepared.input.weightGrams,
            dimensions: prepared.input.dimensions,
            mediaUrl: prepared.input.mediaUrl,
            active: prepared.input.active,
            isDefault: prepared.input.isDefault,
            attributeSignature: prepared.signature,
          });
        }

        await tx.delete(variantInventory).where(eq(variantInventory.variantId, variantId));
        await tx.insert(variantInventory).values({
          variantId,
          quantityOnHand: prepared.input.inventory.quantityOnHand,
          quantityReserved: prepared.input.inventory.quantityReserved,
          inventoryPolicy: prepared.input.inventory.inventoryPolicy,
          lowStockThreshold: prepared.input.inventory.lowStockThreshold,
        });

        await tx.delete(variantAttributeValues).where(eq(variantAttributeValues.variantId, variantId));
        if (prepared.input.attributes.length > 0) {
          await tx.insert(variantAttributeValues).values(
            prepared.input.attributes.map((attribute) => ({
              variantId,
              attributeId: attribute.attributeId,
              optionId: attribute.optionId,
            })),
          );
        }

        await tx
          .delete(variantAttributeOverrides)
          .where(eq(variantAttributeOverrides.variantId, variantId));
        if (prepared.overrides.length > 0) {
          await tx.insert(variantAttributeOverrides).values(
            prepared.overrides.map((value, sortOrder) => ({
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
    }
  });

  const productKind = metadata?.kind ?? existing.kind;

  for (const { variantId, prepared } of updatedVariants) {
    if (productKind === "bundle" && prepared.input.bundleComponents) {
      await replaceBundleComponents(variantId, prepared.input.bundleComponents);
    }

    if (prepared.input.prices) {
      await replaceVariantPrices(variantId, prepared.input.prices);
    }
  }

  if (input.digitalAssets) {
    await replaceDigitalAssets(productId, input.digitalAssets);
  }

  await createSearchJob({
    jobType: "product_reindex",
    relatedProductId: productId,
  });

  return getProductByIdOrSlug(productId);
}

async function assertProductType(productTypeId: string | null | undefined) {
  if (productTypeId === undefined || productTypeId === null) {
    return;
  }

  const [productType] = await db
    .select({ id: productTypes.id })
    .from(productTypes)
    .where(eq(productTypes.id, productTypeId))
    .limit(1);

  if (!productType) {
    throw notFound("PRODUCT_TYPE_NOT_FOUND", "Product type not found");
  }
}

async function prepareVariants(productId: string, variantInputs: ProductVariantInput[]) {
  const signatures = new Set<string>();

  return Promise.all(
    variantInputs.map(async (input) => {
      const signature = signatureFor(input.attributes);

      if (signatures.has(signature)) {
        throw conflict("VARIANT_ATTRIBUTES_CONFLICT", "Variant attribute combination already exists");
      }
      signatures.add(signature);

      const [existingBySignature] = await db
        .select({ id: variants.id, sku: variants.sku })
        .from(variants)
        .where(and(eq(variants.productId, productId), eq(variants.attributeSignature, signature)))
        .limit(1);
      const existingId = input.id ?? existingBySignature?.id;

      if (input.sku !== existingBySignature?.sku) {
        await ensureVariantSkuAvailable(input.sku, existingId);
      }

      await ensureVariantSignatureAvailable(productId, signature, existingId);

      const overrides = (await validateAttributeValues(input.attributeOverrides, { sparse: true })).filter(
        (value): value is ValidatedAttributeValue => value !== null,
      );

      return { input, signature, existingId, overrides };
    }),
  );
}
