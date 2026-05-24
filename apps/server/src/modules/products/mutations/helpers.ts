import { db } from "@ecommerce-platform/db";
import {
  attributeOptions,
  attributes,
  categories,
  collections,
  productTypes,
  products,
  variants,
} from "@ecommerce-platform/db/schema";
import { and, eq, ne } from "drizzle-orm";
import { conflict, notFound } from "../../../lib/api-error";
import { createSearchIndexJob } from "../../search/mutations/create-search-index-job";
import type { SearchIndexJobType } from "../../search/types";

export function createId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}

export function signatureFor(values: { attributeId: string; optionId: string }[] | undefined) {
  if (!values || values.length === 0) {
    return "default";
  }

  return values
    .map((value) => `${value.attributeId}:${value.optionId}`)
    .sort()
    .join("|");
}

export async function createSearchJob(input: {
  jobType: SearchIndexJobType;
  relatedProductId?: string | null;
  relatedVariantId?: string | null;
}) {
  return createSearchIndexJob(input);
}

export async function assertProductExists(productId: string) {
  const [product] = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);

  if (!product) {
    throw notFound("PRODUCT_NOT_FOUND", "Product not found");
  }
}

export async function assertAttributeExists(attributeId: string) {
  const [attribute] = await db
    .select({ id: attributes.id })
    .from(attributes)
    .where(eq(attributes.id, attributeId))
    .limit(1);

  if (!attribute) {
    throw notFound("ATTRIBUTE_NOT_FOUND", "Attribute not found");
  }
}

export async function ensureProductSlugAvailable(slug: string, exceptId?: string) {
  const [existing] = await db
    .select({ id: products.id })
    .from(products)
    .where(
      exceptId ? and(eq(products.slug, slug), ne(products.id, exceptId)) : eq(products.slug, slug),
    )
    .limit(1);

  if (existing) {
    throw conflict("PRODUCT_SLUG_CONFLICT", "Product slug already exists");
  }
}

export async function ensureVariantSkuAvailable(sku: string, exceptId?: string) {
  const [existing] = await db
    .select({ id: variants.id })
    .from(variants)
    .where(exceptId ? and(eq(variants.sku, sku), ne(variants.id, exceptId)) : eq(variants.sku, sku))
    .limit(1);

  if (existing) {
    throw conflict("VARIANT_SKU_CONFLICT", "Variant SKU already exists");
  }
}

export async function ensureVariantSignatureAvailable(
  productId: string,
  signature: string,
  exceptId?: string,
) {
  const conditions = [
    eq(variants.productId, productId),
    eq(variants.attributeSignature, signature),
  ];

  if (exceptId) {
    conditions.push(ne(variants.id, exceptId));
  }

  const [existing] = await db
    .select({ id: variants.id })
    .from(variants)
    .where(and(...conditions))
    .limit(1);

  if (existing) {
    throw conflict("VARIANT_ATTRIBUTES_CONFLICT", "Variant attribute combination already exists");
  }
}

export async function ensureAttributeSlugAvailable(slug: string, exceptId?: string) {
  const [existing] = await db
    .select({ id: attributes.id })
    .from(attributes)
    .where(
      exceptId
        ? and(eq(attributes.slug, slug), ne(attributes.id, exceptId))
        : eq(attributes.slug, slug),
    )
    .limit(1);

  if (existing) {
    throw conflict("ATTRIBUTE_SLUG_CONFLICT", "Attribute slug already exists");
  }
}

export async function ensureProductTypeSlugAvailable(slug: string, exceptId?: string) {
  const [existing] = await db
    .select({ id: productTypes.id })
    .from(productTypes)
    .where(
      exceptId
        ? and(eq(productTypes.slug, slug), ne(productTypes.id, exceptId))
        : eq(productTypes.slug, slug),
    )
    .limit(1);

  if (existing) {
    throw conflict("PRODUCT_TYPE_SLUG_CONFLICT", "Product type slug already exists");
  }
}

export async function ensureAttributeOptionSlugAvailable(
  attributeId: string,
  slug: string,
  exceptId?: string,
) {
  const conditions = [
    eq(attributeOptions.attributeId, attributeId),
    eq(attributeOptions.slug, slug),
  ];

  if (exceptId) {
    conditions.push(ne(attributeOptions.id, exceptId));
  }

  const [existing] = await db
    .select({ id: attributeOptions.id })
    .from(attributeOptions)
    .where(and(...conditions))
    .limit(1);

  if (existing) {
    throw conflict("ATTRIBUTE_OPTION_SLUG_CONFLICT", "Attribute option slug already exists");
  }
}

export async function ensureCategorySlugAvailable(slug: string, exceptId?: string) {
  const [existing] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      exceptId
        ? and(eq(categories.slug, slug), ne(categories.id, exceptId))
        : eq(categories.slug, slug),
    )
    .limit(1);

  if (existing) {
    throw conflict("CATEGORY_SLUG_CONFLICT", "Category slug already exists");
  }
}

export async function ensureCollectionSlugAvailable(slug: string, exceptId?: string) {
  const [existing] = await db
    .select({ id: collections.id })
    .from(collections)
    .where(
      exceptId
        ? and(eq(collections.slug, slug), ne(collections.id, exceptId))
        : eq(collections.slug, slug),
    )
    .limit(1);

  if (existing) {
    throw conflict("COLLECTION_SLUG_CONFLICT", "Collection slug already exists");
  }
}
