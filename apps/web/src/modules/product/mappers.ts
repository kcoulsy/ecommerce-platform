import type { ProductCardProduct } from "@ecommerce-platform/design-system/components/product-card";
import type { ProductInformationProps } from "@ecommerce-platform/design-system/components/product-information";

import type { ApiProduct, ApiVariant } from "./types";

export function mapProductCardProduct(product: ApiProduct): ProductCardProduct {
  const variant = displayVariant(product);

  return {
    id: product.slug || product.id,
    name: product.name,
    category: product.categories[0]?.name ?? "Products",
    price: centsToDisplay(variant?.price),
    originalPrice: centsToOptionalDisplay(variant?.compareAtPrice),
    images: productImages(product, variant),
    new: false,
  };
}

export function mapProductInformationProduct(
  product: ApiProduct,
): ProductInformationProps["product"] {
  const card = mapProductCardProduct(product);
  const stock = stockForDisplayVariant(product);

  return {
    ...card,
    description: product.description ?? "",
    colors: optionsForAttribute(product, "color"),
    sizes: optionsForAttribute(product, "size"),
    stock,
    shipping: product.categories.length > 0 ? "Delivery options calculated at checkout" : undefined,
    specs: specsForProduct(product),
  };
}

export function centsToDisplay(value: number | null | undefined) {
  return (value ?? 0) / 100;
}

export function findSelectedVariant(
  product: ApiProduct,
  selection: { color?: string; size?: string },
) {
  const activeVariants = product.variants.filter((variant) => variant.active);
  const hasColorOptions = optionsForAttribute(product, "color") !== undefined;
  const hasSizeOptions = optionsForAttribute(product, "size") !== undefined;

  if (!hasColorOptions && !hasSizeOptions) {
    return (
      activeVariants.find((variant) => variant.isDefault) ??
      activeVariants[0] ??
      null
    );
  }

  return (
    activeVariants.find((variant) => {
      if (hasColorOptions && optionLabelForAttribute(variant, "color") !== selection.color) {
        return false;
      }

      if (hasSizeOptions && optionLabelForAttribute(variant, "size") !== selection.size) {
        return false;
      }

      return true;
    }) ?? null
  );
}

export function isVariantInStock(variant: ApiVariant | null) {
  if (!variant) return false;
  if (!variant.inventory) return true;

  return variant.inventory.quantityOnHand - variant.inventory.quantityReserved > 0;
}

function centsToOptionalDisplay(value: number | null | undefined) {
  return value === null || value === undefined ? undefined : centsToDisplay(value);
}

function displayVariant(product: ApiProduct) {
  return (
    product.variants.find((variant) => variant.active && variant.isDefault) ??
    product.variants.find((variant) => variant.active) ??
    product.variants[0] ??
    null
  );
}

function productImages(product: ApiProduct, variant: ApiVariant | null) {
  const mediaUrls = product.media
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((media) => media.url);

  return mediaUrls.length > 0 ? mediaUrls : variant?.mediaUrl ? [variant.mediaUrl] : [];
}

function optionsForAttribute(product: ApiProduct, slug: string) {
  const options = new Map<string, string>();

  for (const variant of product.variants) {
    if (!variant.active) continue;

    for (const item of variant.attributes) {
      if (item.attribute.slug.toLowerCase() === slug) {
        options.set(item.option.id, item.option.name);
      }
    }
  }

  return options.size > 0 ? [...options.values()] : undefined;
}

function optionLabelForAttribute(variant: ApiVariant, slug: string) {
  return variant.attributes.find((item) => item.attribute.slug.toLowerCase() === slug)?.option.name;
}

function stockForDisplayVariant(product: ApiProduct) {
  const variant = displayVariant(product);
  const inventory = variant?.inventory;
  if (!inventory) return undefined;

  return Math.max(0, inventory.quantityOnHand - inventory.quantityReserved);
}

function specsForProduct(product: ApiProduct) {
  const specs =
    product.attributeValues
      ?.map((item) => {
        const value = attributeValueLabel(item);
        if (!value) return null;

        return {
          label: item.attribute.name,
          value,
        };
      })
      .filter((spec): spec is { label: string; value: string } => spec !== null) ?? [];

  return specs.length > 0 ? specs : undefined;
}

function attributeValueLabel(item: NonNullable<ApiProduct["attributeValues"]>[number]) {
  if (item.value.option) return item.value.option.name;
  if (item.value.textValue) return item.value.textValue;
  if (item.value.numberValue !== null && item.value.numberValue !== undefined) {
    return `${item.value.numberValue}${item.attribute.unit ? ` ${item.attribute.unit}` : ""}`;
  }
  if (item.value.booleanValue !== null && item.value.booleanValue !== undefined) {
    return item.value.booleanValue ? "Yes" : "No";
  }

  return null;
}
