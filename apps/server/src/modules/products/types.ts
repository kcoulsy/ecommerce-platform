import type {
  attributeOptions,
  attributes,
  categories,
  collections,
  productMedia,
  productAttributeValues,
  products,
  variantAttributeOverrides,
  variantAttributeValues,
  variantInventory,
  variants,
} from "@ecommerce-platform/db/schema";

export type ProductRow = typeof products.$inferSelect;
export type VariantRow = typeof variants.$inferSelect;
export type ProductMediaRow = typeof productMedia.$inferSelect;
export type ProductAttributeValueRow = typeof productAttributeValues.$inferSelect;
export type AttributeRow = typeof attributes.$inferSelect;
export type AttributeOptionRow = typeof attributeOptions.$inferSelect;
export type VariantAttributeValueRow = typeof variantAttributeValues.$inferSelect;
export type VariantAttributeOverrideRow = typeof variantAttributeOverrides.$inferSelect;
export type VariantInventoryRow = typeof variantInventory.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
export type CollectionRow = typeof collections.$inferSelect;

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

export type VariantView = VariantRow & {
  inventory: VariantInventoryRow | null;
  attributes: AttributeValueView[];
  attributeOverrides: TypedVariantAttributeOverrideView[];
};

export type ProductView = ProductRow & {
  media: ProductMediaRow[];
  variants: VariantView[];
  attributes: AttributeRow[];
  attributeValues: TypedAttributeValueView[];
  categories: CategoryRow[];
  collections: CollectionRow[];
};
