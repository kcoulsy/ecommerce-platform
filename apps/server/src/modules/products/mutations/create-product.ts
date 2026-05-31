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
import { getProductByIdOrSlug } from "../queries/get-product-by-id-or-slug";
import { conflict, notFound } from "../../../lib/api-error";
import { defaultSku } from "@ecommerce-platform/shared/sku";
import type { createProductSchema } from "../routes/schemas";
import { replaceProductAssignments } from "./assignments";
import {
  createId,
  createSearchJob,
  ensureProductSlugAvailable,
  ensureVariantSkuAvailable,
  signatureFor,
} from "./helpers";
import { replaceBundleComponents } from "../../catalog/bundles";
import { replaceDigitalAssets } from "../../catalog/digital-entitlements";
import { normalizeProductMetadata } from "../../catalog/product-metadata";
import { replaceVariantPrices } from "../../catalog/variant-prices";
import { validateAttributeValues, type ValidatedAttributeValue } from "./attribute-values";
import { eq } from "drizzle-orm";
import type { z } from "zod";

type CreateProductInput = z.infer<typeof createProductSchema>;
type ProductVariantInput = NonNullable<CreateProductInput["variants"]>[number];

export async function createProduct(input: CreateProductInput) {
  await ensureProductSlugAvailable(input.slug);
  await assertProductType(input.productTypeId);

  const productId = createId("prod");
  const metadata = normalizeProductMetadata(input);
  const variantInputs = normalizeProductVariants(input);
  const preparedVariants = await prepareVariants(variantInputs);
  const createdVariants: { variantId: string; prepared: (typeof preparedVariants)[number] }[] = [];

  await db.transaction(async (tx) => {
    await tx.insert(products).values({
      id: productId,
      name: input.name,
      slug: input.slug,
      description: input.description,
      productTypeId: input.productTypeId,
      kind: metadata.kind,
      requiresShipping: metadata.requiresShipping,
      trackInventory: metadata.trackInventory,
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

    for (const prepared of preparedVariants) {
      const variantId = createId("var");
      createdVariants.push({ variantId, prepared });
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

      await tx.insert(variantInventory).values({
        variantId,
        quantityOnHand: prepared.input.inventory.quantityOnHand,
        quantityReserved: prepared.input.inventory.quantityReserved,
        inventoryPolicy: prepared.input.inventory.inventoryPolicy,
        lowStockThreshold: prepared.input.inventory.lowStockThreshold,
      });

      if (prepared.input.attributes.length > 0) {
        await tx.insert(variantAttributeValues).values(
          prepared.input.attributes.map((attribute) => ({
            variantId,
            attributeId: attribute.attributeId,
            optionId: attribute.optionId,
          })),
        );
      }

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
  });

  for (const { variantId, prepared } of createdVariants) {
    if (metadata.kind === "bundle" && prepared.input.bundleComponents?.length) {
      await replaceBundleComponents(variantId, prepared.input.bundleComponents);
    }

    if (prepared.input.prices?.length) {
      await replaceVariantPrices(variantId, prepared.input.prices);
    }
  }

  if (input.digitalAssets.length > 0) {
    await replaceDigitalAssets(productId, input.digitalAssets);
  }

  await createSearchJob({
    jobType: "product_reindex",
    relatedProductId: productId,
  });

  return getProductByIdOrSlug(productId);
}

async function assertProductType(productTypeId: string | null | undefined) {
  if (!productTypeId) {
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

function normalizeProductVariants(input: CreateProductInput): ProductVariantInput[] {
  if (input.variants && input.variants.length > 0) {
    return ensureDefaultVariant(input.variants);
  }

  return [
    {
      sku: defaultSku(input.slug),
      price: 0,
      compareAtPrice: undefined,
      currency: "USD",
      inventoryPolicy: "deny_when_out_of_stock",
      weightGrams: undefined,
      dimensions: undefined,
      mediaUrl: undefined,
      active: true,
      isDefault: true,
      attributeOverrides: [],
      attributes: [],
      inventory: {
        quantityOnHand: 0,
        quantityReserved: 0,
        inventoryPolicy: "deny_when_out_of_stock",
        lowStockThreshold: 0,
      },
    },
  ];
}

function ensureDefaultVariant(variantInputs: ProductVariantInput[]) {
  const defaultIndex = variantInputs.findIndex((variant) => variant.attributes.length === 0);

  return variantInputs.map((variant, index) => ({
    ...variant,
    isDefault: variant.isDefault || index === defaultIndex,
  }));
}

async function prepareVariants(variantInputs: ProductVariantInput[]) {
  const signatures = new Set<string>();
  const skus = new Set<string>();

  return Promise.all(
    variantInputs.map(async (input) => {
      if (skus.has(input.sku)) {
        throw conflict("VARIANT_SKU_CONFLICT", "Variant SKU already exists");
      }
      skus.add(input.sku);
      await ensureVariantSkuAvailable(input.sku);
      const signature = signatureFor(input.attributes);

      if (signatures.has(signature)) {
        throw conflict("VARIANT_ATTRIBUTES_CONFLICT", "Variant attribute combination already exists");
      }
      signatures.add(signature);

      const overrides = (await validateAttributeValues(input.attributeOverrides, { sparse: true })).filter(
        (value): value is ValidatedAttributeValue => value !== null,
      );

      return { input, signature, overrides };
    }),
  );
}

