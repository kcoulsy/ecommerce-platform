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
    bundleComponents: variant.bundleComponents.map((component) => ({
      id: component.id,
      bundleVariantId: component.bundleVariantId,
      componentVariantId: component.componentVariantId,
      quantity: component.quantity,
      sortOrder: component.sortOrder,
      componentSku: component.component?.sku ?? null,
      componentProductId: component.component?.productId ?? null,
      componentProductName: component.component?.productName ?? null,
      componentProductSlug: component.component?.productSlug ?? null,
    })),
    prices: variant.prices.map((rule) => ({
      id: rule.id,
      currency: rule.currency,
      countryCode: rule.countryCode,
      minQuantity: rule.minQuantity,
      price: rule.price,
      compareAtPrice: rule.compareAtPrice,
      startsAt: rule.startsAt?.toISOString() ?? null,
      endsAt: rule.endsAt?.toISOString() ?? null,
      priority: rule.priority,
    })),
    inventory: variant.inventory ? mapInventory(variant.inventory) : null,
    createdAt: variant.createdAt.toISOString(),
    updatedAt: variant.updatedAt.toISOString(),
  };
}
