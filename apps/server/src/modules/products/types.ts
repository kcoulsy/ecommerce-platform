import type {
  attributeOptions,
  attributes,
  categories,
  collections,
  productMedia,
  products,
  searchIndexJobs,
  variantAttributeValues,
  variantInventory,
  variants,
} from "@ecommerce-platform/db/schema";

export type ProductRow = typeof products.$inferSelect;
export type VariantRow = typeof variants.$inferSelect;
export type ProductMediaRow = typeof productMedia.$inferSelect;
export type AttributeRow = typeof attributes.$inferSelect;
export type AttributeOptionRow = typeof attributeOptions.$inferSelect;
export type VariantAttributeValueRow = typeof variantAttributeValues.$inferSelect;
export type VariantInventoryRow = typeof variantInventory.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
export type CollectionRow = typeof collections.$inferSelect;
export type SearchIndexJobRow = typeof searchIndexJobs.$inferSelect;

export type AttributeValueView = {
  attribute: AttributeRow;
  option: AttributeOptionRow;
};

export type VariantView = VariantRow & {
  inventory: VariantInventoryRow | null;
  attributes: AttributeValueView[];
};

export type ProductView = ProductRow & {
  media: ProductMediaRow[];
  variants: VariantView[];
  attributes: AttributeRow[];
  categories: CategoryRow[];
  collections: CollectionRow[];
};
