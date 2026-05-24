import { beforeEach, describe, expect, test } from "bun:test";
import { app, resetTestDatabase } from "../../../test/setup";
import { adminHeaders, json, jsonRequest } from "../../../test/http";
import { createAttribute, createAttributeOption, createProduct } from "./test-helpers";

beforeEach(resetTestDatabase);

describe("variant routes", () => {
  test("creates variants, validates inventory updates, and hides inactive variants from storefront routes", async () => {
    const attribute = await createAttribute();
    const option = await createAttributeOption(attribute.data.id);
    const product = await createProduct({
      name: "Classic Tee",
      slug: "classic-tee",
      status: "active",
      attributes: [{ attributeId: attribute.data.id }],
    });

    const createdVariant = await jsonRequest(
      "POST",
      `/v1/admin/products/${product.data.id}/variants`,
      {
        sku: "TEE-S",
        price: 2500,
        currency: "USD",
        attributes: [{ attributeId: attribute.data.id, optionId: option.data.id }],
        inventory: { quantityOnHand: 8, quantityReserved: 2, lowStockThreshold: 1 },
      },
    );
    expect(createdVariant.status).toBe(201);
    const createdVariantBody = await json<{
      data: { variants: { id: string; sku: string; inventory: { available: number } }[] };
    }>(createdVariant);
    expect(createdVariantBody.data.variants).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ sku: "TEE-S", inventory: expect.objectContaining({ available: 6 }) }),
      ]),
    );

    const variantId = createdVariantBody.data.variants.find((variant) => variant.sku === "TEE-S")!.id;
    const badInventory = await jsonRequest("PATCH", `/v1/admin/variants/${variantId}/inventory`, {
      quantityOnHand: -1,
    });
    expect(badInventory.status).toBe(422);

    const inventory = await jsonRequest("PATCH", `/v1/admin/variants/${variantId}/inventory`, {
      quantityOnHand: 10,
      quantityReserved: 4,
      lowStockThreshold: 3,
    });
    expect(inventory.status).toBe(200);
    expect(await json(inventory)).toMatchObject({
      data: { quantityOnHand: 10, quantityReserved: 4, available: 6, lowStockThreshold: 3 },
    });

    const deactivate = await app.request(`/v1/admin/variants/${variantId}`, {
      method: "DELETE",
      headers: adminHeaders,
    });
    expect(deactivate.status).toBe(200);

    const storefrontVariants = await app.request(`/v1/products/${product.data.id}/variants`);
    expect(storefrontVariants.status).toBe(200);
    const storefrontVariantsBody = await json<{ data: { sku: string }[] }>(storefrontVariants);
    expect(storefrontVariantsBody.data.map((variant) => variant.sku)).not.toContain("TEE-S");
  });

  test("rejects bad variant payloads and duplicate SKUs", async () => {
    const attribute = await createAttribute();
    const option = await createAttributeOption(attribute.data.id);
    const product = await createProduct({
      name: "Classic Tee",
      slug: "classic-tee",
      status: "active",
      attributes: [{ attributeId: attribute.data.id }],
    });

    const invalid = await jsonRequest("POST", `/v1/admin/products/${product.data.id}/variants`, {
      sku: "",
      price: -1,
      attributes: [],
    });
    expect(invalid.status).toBe(422);

    await jsonRequest("POST", `/v1/admin/products/${product.data.id}/variants`, {
      sku: "TEE-S",
      price: 2500,
      attributes: [{ attributeId: attribute.data.id, optionId: option.data.id }],
    });

    const duplicate = await jsonRequest("POST", `/v1/admin/products/${product.data.id}/variants`, {
      sku: "TEE-S",
      price: 2500,
      attributes: [{ attributeId: attribute.data.id, optionId: option.data.id }],
    });
    expect(duplicate.status).toBe(409);
    expect(await json(duplicate)).toMatchObject({
      error: { code: "VARIANT_SKU_CONFLICT", message: "Variant SKU already exists" },
    });
  });

  test("stores variant attribute overrides without changing product defaults", async () => {
    const size = await createAttribute({ name: "Size", slug: "size", valueType: "option" });
    const small = await createAttributeOption(size.data.id, { name: "Small", slug: "small" });
    const width = await createAttribute({ name: "Width", slug: "width", valueType: "number", unit: "cm" });
    const product = await createProduct({
      name: "Classic Shelf",
      slug: "classic-shelf",
      status: "active",
      attributes: [
        { attributeId: size.data.id },
        { attributeId: width.data.id, numberValue: 40 },
      ],
    });

    const createdVariant = await jsonRequest(
      "POST",
      `/v1/admin/products/${product.data.id}/variants`,
      {
        sku: "SHELF-S",
        price: 2500,
        attributes: [{ attributeId: size.data.id, optionId: small.data.id }],
        attributeOverrides: [{ attributeId: width.data.id, numberValue: 36 }],
      },
    );
    expect(createdVariant.status).toBe(201);
    const createdBody = await json<{
      data: {
        attributeValues: unknown[];
        variants: { id: string; sku: string; attributeOverrides: unknown[] }[];
      };
    }>(createdVariant);
    expect(createdBody.data.attributeValues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          attribute: expect.objectContaining({ id: width.data.id }),
          value: expect.objectContaining({ numberValue: 40 }),
        }),
      ]),
    );
    const shelfVariant = createdBody.data.variants.find((variant) => variant.sku === "SHELF-S")!;
    expect(shelfVariant.attributeOverrides).toEqual([
      expect.objectContaining({
        attribute: expect.objectContaining({ id: width.data.id, unit: "cm" }),
        value: expect.objectContaining({ numberValue: 36 }),
      }),
    ]);

    const variantId = shelfVariant.id;
    const invalidOption = await jsonRequest("PATCH", `/v1/admin/variants/${variantId}`, {
      attributeOverrides: [{ attributeId: width.data.id, optionId: small.data.id }],
    });
    expect(invalidOption.status).toBe(422);
  });
});
