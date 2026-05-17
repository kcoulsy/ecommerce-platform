import type { AttributeRow, AttributeOptionRow } from "../types";

export function mapAttribute(attribute: AttributeRow) {
  return {
    id: attribute.id,
    name: attribute.name,
    slug: attribute.slug,
    createdAt: attribute.createdAt.toISOString(),
    updatedAt: attribute.updatedAt.toISOString(),
  };
}

export function mapAttributeOption(option: AttributeOptionRow) {
  return {
    id: option.id,
    attributeId: option.attributeId,
    name: option.name,
    slug: option.slug,
    sortOrder: option.sortOrder,
    createdAt: option.createdAt.toISOString(),
    updatedAt: option.updatedAt.toISOString(),
  };
}
