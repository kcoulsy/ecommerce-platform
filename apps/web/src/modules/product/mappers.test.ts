import { describe, expect, test } from "vitest";

import {
  centsToDisplay,
  findSelectedVariant,
  isVariantInStock,
  mapProductCardProduct,
  mapProductInformationProduct,
} from "./mappers";
import type { ApiProduct } from "./types";

const baseProduct: ApiProduct = {
  id: "prod_1",
  name: "Test product",
  slug: "test-product",
  description: "A useful product",
  seoTitle: null,
  seoDescription: null,
  media: [{ id: "media_1", url: "https://example.com/product.jpg", alt: null, sortOrder: 0 }],
  categories: [{ id: "cat_1", name: "Furniture", slug: "furniture" }],
  variants: [
    {
      id: "var_1",
      sku: "SKU-1",
      price: 1299,
      compareAtPrice: 1599,
      currency: "USD",
      mediaUrl: null,
      active: true,
      isDefault: true,
      attributes: [],
      inventory: { quantityOnHand: 10, quantityReserved: 3 },
    },
  ],
};

describe("product mappers", () => {
  test("converts integer cents to display price units", () => {
    expect(centsToDisplay(1299)).toBe(12.99);
  });

  test("maps product cards with category, media, and default variant pricing", () => {
    expect(mapProductCardProduct(baseProduct)).toEqual({
      id: "test-product",
      name: "Test product",
      category: "Furniture",
      price: 12.99,
      originalPrice: 15.99,
      images: ["https://example.com/product.jpg"],
      new: false,
    });
  });

  test("falls back when category, media, or default variant are missing", () => {
    const product = {
      ...baseProduct,
      media: [],
      categories: [],
      variants: [{ ...baseProduct.variants[0]!, mediaUrl: "https://example.com/variant.jpg", isDefault: false }],
    };

    expect(mapProductCardProduct(product)).toMatchObject({
      category: "Products",
      images: ["https://example.com/variant.jpg"],
      price: 12.99,
    });
  });

  test("derives variant option labels and stock for product detail", () => {
    const product = {
      ...baseProduct,
      variants: [
        {
          ...baseProduct.variants[0]!,
          attributes: [
            {
              attribute: { id: "attr_1", name: "Color", slug: "color" },
              option: { id: "opt_1", name: "Black", slug: "black" },
            },
            {
              attribute: { id: "attr_2", name: "Size", slug: "size" },
              option: { id: "opt_2", name: "Large", slug: "large" },
            },
          ],
        },
      ],
    };

    expect(mapProductInformationProduct(product)).toMatchObject({
      colors: ["Black"],
      sizes: ["Large"],
      stock: 7,
    });
  });

  test("maps product attribute values into product detail specs", () => {
    const product: ApiProduct = {
      ...baseProduct,
      attributeValues: [
        {
          attribute: { id: "attr_material", name: "Material", slug: "material", unit: null },
          value: { textValue: "Cotton fleece", numberValue: null, booleanValue: null, option: null },
        },
        {
          attribute: { id: "attr_width", name: "Width", slug: "width", unit: "cm" },
          value: { textValue: null, numberValue: 45.5, booleanValue: null, option: null },
        },
      ],
    };

    expect(mapProductInformationProduct(product)).toMatchObject({
      specs: [
        { label: "Material", value: "Cotton fleece" },
        { label: "Width", value: "45.5 cm" },
      ],
    });
  });

  test("resolves selected option labels to an active variant", () => {
    const product: ApiProduct = {
      ...baseProduct,
      variants: [
        variantWithOptions("var_black_s", "Black", "Small"),
        variantWithOptions("var_black_l", "Black", "Large"),
        variantWithOptions("var_oak_s", "Oak", "Small"),
      ],
    };

    expect(findSelectedVariant(product, { color: "Black", size: "Large" })?.id).toBe(
      "var_black_l",
    );
    expect(findSelectedVariant(product, { color: "Walnut", size: "Large" })).toBeNull();
  });

  test("uses the active default variant when there are no selectable options", () => {
    const product: ApiProduct = {
      ...baseProduct,
      variants: [
        { ...baseProduct.variants[0]!, id: "var_first", isDefault: false },
        { ...baseProduct.variants[0]!, id: "var_default", isDefault: true },
      ],
    };

    expect(findSelectedVariant(product, {})?.id).toBe("var_default");
  });

  test("treats variants with depleted inventory as out of stock", () => {
    expect(
      isVariantInStock({
        ...baseProduct.variants[0]!,
        inventory: { quantityOnHand: 2, quantityReserved: 2 },
      }),
    ).toBe(false);
  });
});

function variantWithOptions(id: string, color: string, size: string) {
  return {
    ...baseProduct.variants[0]!,
    id,
    attributes: [
      {
        attribute: { id: `attr_color_${id}`, name: "Color", slug: "color" },
        option: { id: `opt_color_${id}`, name: color, slug: color.toLowerCase() },
      },
      {
        attribute: { id: `attr_size_${id}`, name: "Size", slug: "size" },
        option: { id: `opt_size_${id}`, name: size, slug: size.toLowerCase() },
      },
    ],
  };
}
