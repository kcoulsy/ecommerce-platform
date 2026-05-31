import type {
  attributeOptions,
  attributes,
  bundleComponents,
  categories,
  collections,
  digitalAssets,
  productMedia,
  productTypes,
  productTypeAttributes,
  productAttributeValues,
  products,
  variantAttributeOverrides,
  variantAttributeValues,
  variantInventory,
  variantPrices,
  variants,
} from "@ecommerce-platform/db/schema";

export type ProductRow = typeof products.$inferSelect;
export type VariantRow = typeof variants.$inferSelect;
export type ProductMediaRow = typeof productMedia.$inferSelect;
export type ProductTypeRow = typeof productTypes.$inferSelect;
export type ProductTypeAttributeRow = typeof productTypeAttributes.$inferSelect;
export type ProductAttributeValueRow = typeof productAttributeValues.$inferSelect;
export type AttributeRow = typeof attributes.$inferSelect;
export type AttributeOptionRow = typeof attributeOptions.$inferSelect;
export type VariantAttributeValueRow = typeof variantAttributeValues.$inferSelect;
export type VariantAttributeOverrideRow = typeof variantAttributeOverrides.$inferSelect;
export type VariantInventoryRow = typeof variantInventory.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
export type CollectionRow = typeof collections.$inferSelect;
export type DigitalAssetRow = typeof digitalAssets.$inferSelect;
export type BundleComponentRow = typeof bundleComponents.$inferSelect;
export type VariantPriceRow = typeof variantPrices.$inferSelect;

export type AttributeValueView = {
  attribute: AttributeRow;
  option: AttributeOptionRow;
};

export type TypedAttributeValueView = ProductAttributeValueRow & {
  attribute: AttributeRow;
  option: AttributeOptionRow | null;
};

export type TypedVariantAttributeOverrideView = VariantAttributeOverrideRow & {
  attribute: AttributeRow;
  option: AttributeOptionRow | null;
};

export type BundleComponentView = BundleComponentRow & {
  component: {
    sku: string;
    productId: string;
    productName: string;
    productSlug: string;
  } | null;
};

export type VariantView = VariantRow & {
  inventory: VariantInventoryRow | null;
  attributes: AttributeValueView[];
  attributeOverrides: TypedVariantAttributeOverrideView[];
  bundleComponents: BundleComponentView[];
  prices: VariantPriceRow[];
};

export type ProductView = ProductRow & {
  productType: ProductTypeView | null;
  media: ProductMediaRow[];
  variants: VariantView[];
  attributes: AttributeRow[];
  attributeValues: TypedAttributeValueView[];
  categories: CategoryRow[];
  collections: CollectionRow[];
  digitalAssets: DigitalAssetRow[];
};

export type ProductTypeAttributeView = ProductTypeAttributeRow & {
  attribute: AttributeRow;
};

export type ProductTypeView = ProductTypeRow & {
  attributes: ProductTypeAttributeView[];
};
