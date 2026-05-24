import type { ProductView } from "../types";
import { mapAttribute, mapProductType, mapTypedAttributeValue } from "./attribute-mappers";
import { mapCategory } from "./category-mapper";
import { mapCollection } from "./collection-mapper";
import { mapMedia } from "./media-mapper";
import { mapVariant } from "./variant-mapper";

export function mapProduct(product: ProductView) {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    kind: product.kind,
    requiresShipping: product.requiresShipping,
    trackInventory: product.trackInventory,
    productType: product.productType ? mapProductType(product.productType) : null,
    status: product.status,
    seoTitle: product.seoTitle,
    seoDescription: product.seoDescription,
    media: product.media.map(mapMedia),
    attributes: product.attributes.map(mapAttribute),
    attributeValues: product.attributeValues.map(mapTypedAttributeValue),
    variants: product.variants.map(mapVariant),
    categories: product.categories.map(mapCategory),
    collections: product.collections.map(mapCollection),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

export function mapProductSummary(product: ProductView) {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    kind: product.kind,
    requiresShipping: product.requiresShipping,
    trackInventory: product.trackInventory,
    productType: product.productType ? mapProductType(product.productType) : null,
    status: product.status,
    seoTitle: product.seoTitle,
    seoDescription: product.seoDescription,
    media: product.media.map(mapMedia),
    attributeValues: product.attributeValues.map(mapTypedAttributeValue),
    variants: product.variants.map(mapVariant),
    categories: product.categories.map(mapCategory),
    collections: product.collections.map(mapCollection),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}
