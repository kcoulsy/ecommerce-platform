import { db } from "@ecommerce-platform/db";
import {
  attributeOptions,
  attributes,
  categories,
  collections,
  productAttributes,
  productAttributeValues,
  productCategories,
  productCollections,
  productMedia,
  productTypeAttributes,
  productTypes,
  variantAttributeOverrides,
  variantAttributeValues,
  variantInventory,
  variants,
} from "@ecommerce-platform/db/schema";
import { asc, eq, inArray } from "drizzle-orm";
import type {
  AttributeOptionRow,
  AttributeRow,
  ProductRow,
  ProductTypeView,
  ProductView,
  VariantInventoryRow,
  TypedVariantAttributeOverrideView,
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
  const [
    mediaRows,
    productAttributeRows,
    productAttributeValueRows,
    productTypeRow,
    variantRows,
    productCategoryRows,
    productCollectionRows,
  ] = await Promise.all([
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
        .select({
          value: productAttributeValues,
          attribute: attributes,
          option: attributeOptions,
        })
        .from(productAttributeValues)
        .innerJoin(attributes, eq(attributes.id, productAttributeValues.attributeId))
        .leftJoin(attributeOptions, eq(attributeOptions.id, productAttributeValues.optionId))
        .where(eq(productAttributeValues.productId, product.id))
        .orderBy(asc(attributes.sortOrder), asc(attributes.name), asc(productAttributeValues.sortOrder)),
      hydrateProductType(product.productTypeId),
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
    productType: productTypeRow,
    media: mediaRows,
    attributes: productAttributeRows.map((row) => row.attribute),
    attributeValues: productAttributeValueRows.map((row) => ({
      ...row.value,
      attribute: row.attribute,
      option: row.option,
    })),
    variants: hydratedVariants,
    categories: productCategoryRows.map((row) => row.category),
    collections: productCollectionRows.map((row) => row.collection),
  };
}

async function hydrateProductType(productTypeId: string | null): Promise<ProductTypeView | null> {
  if (!productTypeId) {
    return null;
  }

  const [productType] = await db
    .select()
    .from(productTypes)
    .where(eq(productTypes.id, productTypeId))
    .limit(1);

  if (!productType) {
    return null;
  }

  const assignmentRows = await db
    .select({
      assignment: productTypeAttributes,
      attribute: attributes,
    })
    .from(productTypeAttributes)
    .innerJoin(attributes, eq(attributes.id, productTypeAttributes.attributeId))
    .where(eq(productTypeAttributes.productTypeId, productType.id))
    .orderBy(asc(productTypeAttributes.sortOrder), asc(attributes.sortOrder), asc(attributes.name));

  return {
    ...productType,
    attributes: assignmentRows.map((row) => ({
      ...row.assignment,
      attribute: row.attribute,
    })),
  };
}

async function hydrateVariants(variantRows: VariantRow[]): Promise<VariantView[]> {
  if (variantRows.length === 0) {
    return [];
  }

  const variantIds = variantRows.map((variant) => variant.id);
  const [inventoryRows, attributeRows, overrideRows] = await Promise.all([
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
    db
      .select({
        value: variantAttributeOverrides,
        attribute: attributes,
        option: attributeOptions,
      })
      .from(variantAttributeOverrides)
      .innerJoin(attributes, eq(attributes.id, variantAttributeOverrides.attributeId))
      .leftJoin(attributeOptions, eq(attributeOptions.id, variantAttributeOverrides.optionId))
      .where(inArray(variantAttributeOverrides.variantId, variantIds))
      .orderBy(asc(attributes.name)),
  ]);

  const inventoryByVariantId = new Map<string, VariantInventoryRow>();
  const attributesByVariantId = new Map<
    string,
    { attribute: AttributeRow; option: AttributeOptionRow }[]
  >();
  const overridesByVariantId = new Map<string, TypedVariantAttributeOverrideView[]>();

  for (const inventory of inventoryRows) {
    inventoryByVariantId.set(inventory.variantId, inventory);
  }

  for (const row of attributeRows) {
    const values = attributesByVariantId.get(row.value.variantId) ?? [];
    values.push({ attribute: row.attribute, option: row.option });
    attributesByVariantId.set(row.value.variantId, values);
  }

  for (const row of overrideRows) {
    const values = overridesByVariantId.get(row.value.variantId) ?? [];
    values.push({ ...row.value, attribute: row.attribute, option: row.option });
    overridesByVariantId.set(row.value.variantId, values);
  }

  return variantRows.map((variant) => ({
    ...variant,
    inventory: inventoryByVariantId.get(variant.id) ?? null,
    attributes: attributesByVariantId.get(variant.id) ?? [],
    attributeOverrides: overridesByVariantId.get(variant.id) ?? [],
  }));
}
