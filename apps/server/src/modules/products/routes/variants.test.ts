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
      attributeIds: [attribute.data.id],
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
    expect(createdVariantBody.data.variants).toMatchObject([
      { sku: "TEE-S", inventory: { available: 6 } },
    ]);

    const variantId = createdVariantBody.data.variants[0]!.id;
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
    const storefrontVariantsBody = await json<{ data: unknown[] }>(storefrontVariants);
    expect(storefrontVariantsBody.data).toEqual([]);
  });

  test("rejects bad variant payloads and duplicate SKUs", async () => {
    const attribute = await createAttribute();
    const option = await createAttributeOption(attribute.data.id);
    const product = await createProduct({
      name: "Classic Tee",
      slug: "classic-tee",
      status: "active",
      attributeIds: [attribute.data.id],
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
});
