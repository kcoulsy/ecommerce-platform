import type { ProductView } from "../types";
import { mapAttribute, mapProductType, mapTypedAttributeValue } from "./attribute-mappers";
import { mapCategory } from "./category-mapper";
import { mapCollection } from "./collection-mapper";
import { mapMedia } from "./media-mapper";
import { mapVariant } from "./variant-mapper";

type MapProductOptions = {
  redactDigitalAssetUrls?: boolean;
};

export function mapProduct(product: ProductView, options?: MapProductOptions) {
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
    digitalAssets: product.digitalAssets.map((asset) => ({
      id: asset.id,
      name: asset.name,
      ...(options?.redactDigitalAssetUrls ? {} : { url: asset.url }),
      deliveryType: asset.deliveryType,
      sortOrder: asset.sortOrder,
      ...(options?.redactDigitalAssetUrls ? {} : { maxDownloads: asset.maxDownloads }),
    })),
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
