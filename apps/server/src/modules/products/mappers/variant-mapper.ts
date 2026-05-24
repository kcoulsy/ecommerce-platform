import type { AttributeOptionRow, AttributeRow, VariantView } from "../types";
import { mapAttribute, mapAttributeOption, mapTypedAttributeValue } from "./attribute-mappers";
import { mapInventory } from "../../inventory/mappers";

export function mapVariant(variant: VariantView) {
  return {
    id: variant.id,
    productId: variant.productId,
    sku: variant.sku,
    price: variant.price,
    compareAtPrice: variant.compareAtPrice,
    currency: variant.currency,
    inventoryPolicy: variant.inventoryPolicy,
    weightGrams: variant.weightGrams,
    dimensions: variant.dimensions,
    mediaUrl: variant.mediaUrl,
    active: variant.active,
    isDefault: variant.isDefault,
    attributeSignature: variant.attributeSignature,
    attributes: variant.attributes.map(
      ({ attribute, option }: { attribute: AttributeRow; option: AttributeOptionRow }) => ({
        attribute: mapAttribute(attribute),
        option: mapAttributeOption(option),
      }),
    ),
    attributeOverrides: variant.attributeOverrides.map(mapTypedAttributeValue),
    inventory: mapInventory(variant.inventory),
    createdAt: variant.createdAt.toISOString(),
    updatedAt: variant.updatedAt.toISOString(),
  };
}
