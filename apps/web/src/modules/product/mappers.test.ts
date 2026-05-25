import { describe, expect, test } from "vitest";

import { centsToDisplay, mapProductCardProduct, mapProductInformationProduct } from "./mappers";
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
});
