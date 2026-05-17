import { db } from "@ecommerce-platform/db";
import {
  attributeOptions,
  attributes,
  categories,
  collections,
  productAttributes,
  productCategories,
  productCollections,
  productMedia,
  variantAttributeValues,
  variantInventory,
  variants,
} from "@ecommerce-platform/db/schema";
import { asc, eq, inArray } from "drizzle-orm";
import type {
  AttributeOptionRow,
  AttributeRow,
  ProductRow,
  ProductView,
  VariantInventoryRow,
  VariantRow,
  VariantView,
} from "../types";

export async function hydrateProducts(
  productRows: ProductRow[],
  options: { includeInactiveVariants: boolean },
) {
  return Promise.all(productRows.map((product) => hydrateProduct(product, options)));
}

export async function hydrateProduct(
  product: ProductRow,
  options: { includeInactiveVariants: boolean },
): Promise<ProductView> {
  const [mediaRows, productAttributeRows, variantRows, productCategoryRows, productCollectionRows] =
    await Promise.all([
      db
        .select()
        .from(productMedia)
        .where(eq(productMedia.productId, product.id))
        .orderBy(asc(productMedia.sortOrder)),
      db
        .select({ attribute: attributes })
        .from(productAttributes)
        .innerJoin(attributes, eq(attributes.id, productAttributes.attributeId))
        .where(eq(productAttributes.productId, product.id))
        .orderBy(asc(attributes.name)),
      db
        .select()
        .from(variants)
        .where(eq(variants.productId, product.id))
        .orderBy(asc(variants.createdAt), asc(variants.id)),
      db
        .select({ category: categories })
        .from(productCategories)
        .innerJoin(categories, eq(categories.id, productCategories.categoryId))
        .where(eq(productCategories.productId, product.id))
        .orderBy(asc(productCategories.sortOrder), asc(categories.name)),
      db
        .select({ collection: collections })
        .from(productCollections)
        .innerJoin(collections, eq(collections.id, productCollections.collectionId))
        .where(eq(productCollections.productId, product.id))
        .orderBy(asc(productCollections.sortOrder), asc(collections.name)),
    ]);

  const hydratedVariants = await hydrateVariants(
    options.includeInactiveVariants ? variantRows : variantRows.filter((variant) => variant.active),
  );

  return {
    ...product,
    media: mediaRows,
    attributes: productAttributeRows.map((row) => row.attribute),
    variants: hydratedVariants,
    categories: productCategoryRows.map((row) => row.category),
    collections: productCollectionRows.map((row) => row.collection),
  };
}

async function hydrateVariants(variantRows: VariantRow[]): Promise<VariantView[]> {
  if (variantRows.length === 0) {
    return [];
  }

  const variantIds = variantRows.map((variant) => variant.id);
  const [inventoryRows, attributeRows] = await Promise.all([
    db.select().from(variantInventory).where(inArray(variantInventory.variantId, variantIds)),
    db
      .select({
        value: variantAttributeValues,
        attribute: attributes,
        option: attributeOptions,
      })
      .from(variantAttributeValues)
      .innerJoin(attributes, eq(attributes.id, variantAttributeValues.attributeId))
      .innerJoin(attributeOptions, eq(attributeOptions.id, variantAttributeValues.optionId))
      .where(inArray(variantAttributeValues.variantId, variantIds))
      .orderBy(asc(attributes.name), asc(attributeOptions.sortOrder)),
  ]);

  const inventoryByVariantId = new Map<string, VariantInventoryRow>();
  const attributesByVariantId = new Map<
    string,
    { attribute: AttributeRow; option: AttributeOptionRow }[]
  >();

  for (const inventory of inventoryRows) {
    inventoryByVariantId.set(inventory.variantId, inventory);
  }

  for (const row of attributeRows) {
    const values = attributesByVariantId.get(row.value.variantId) ?? [];
    values.push({ attribute: row.attribute, option: row.option });
    attributesByVariantId.set(row.value.variantId, values);
  }

  return variantRows.map((variant) => ({
    ...variant,
    inventory: inventoryByVariantId.get(variant.id) ?? null,
    attributes: attributesByVariantId.get(variant.id) ?? [],
  }));
}
