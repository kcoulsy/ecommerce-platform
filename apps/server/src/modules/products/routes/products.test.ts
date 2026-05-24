import { beforeEach, describe, expect, test } from "bun:test";
import { app, resetTestDatabase } from "../../../test/setup";
import { adminHeaders, json, jsonRequest } from "../../../test/http";
import {
  createAttribute,
  createAttributeOption,
  createCategory,
  createCollection,
  createProduct,
  createProductType,
} from "./test-helpers";

beforeEach(resetTestDatabase);

describe("product routes", () => {
  test("validates product request bodies and query params before creating data", async () => {
    const response = await jsonRequest("POST", "/v1/admin/products", {
      name: "",
      slug: "invalid-product",
      media: [{ url: "not-a-url" }],
    });

    expect(response.status).toBe(422);
    const body = await json<{ error: { code: string; details: { issues: unknown[] } } }>(response);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details.issues).toBeArray();
    expect(body.error.details.issues.length).toBeGreaterThanOrEqual(2);

    const invalidQuery = await app.request("/v1/products?limit=0");
    expect(invalidQuery.status).toBe(422);

    const list = await app.request("/v1/admin/products", { headers: adminHeaders });
    const listBody = await json<{ data: unknown[] }>(list);
    expect(listBody.data).toHaveLength(0);
  });

  test("creates products with assignments and exposes active products to the storefront", async () => {
    const category = await createCategory();
    const collection = await createCollection();
    const attribute = await createAttribute();

    const created = await createProduct({
      name: "Classic Tee",
      slug: "classic-tee",
      description: "Soft cotton tee",
      status: "active",
      media: [{ url: "https://cdn.example.com/tee.jpg", alt: "Tee", sortOrder: 0 }],
      attributes: [{ attributeId: attribute.data.id }],
      categoryIds: [category.data.id],
      collectionIds: [collection.data.id],
    });

    await createProduct({
      name: "Hidden Tee",
      slug: "hidden-tee",
      status: "draft",
    });

    const detail = await app.request("/v1/products/classic-tee");
    expect(detail.status).toBe(200);
    expect(await json(detail)).toMatchObject({
      data: {
        id: created.data.id,
        slug: "classic-tee",
        status: "active",
        media: [{ url: "https://cdn.example.com/tee.jpg", alt: "Tee" }],
        attributes: [{ id: attribute.data.id, slug: "size" }],
        categories: [{ id: category.data.id, slug: "shirts" }],
        collections: [{ id: collection.data.id, slug: "summer" }],
      },
    });

    const list = await app.request("/v1/products?limit=10");
    expect(list.status).toBe(200);
    const listBody = await json<{ data: { slug: string }[]; pageInfo: { hasNextPage: boolean } }>(
      list,
    );
    expect(listBody.data.map((product) => product.slug)).toEqual(["classic-tee"]);
    expect(listBody.pageInfo.hasNextPage).toBe(false);
  });

  test("creates simple products with a default sellable variant", async () => {
    const created = await createProduct({
      name: "Consultation",
      slug: "consultation",
      kind: "service",
      requiresShipping: false,
      trackInventory: false,
      status: "active",
      variants: [
        {
          sku: "CONSULT-30",
          price: 7500,
          currency: "USD",
          attributes: [],
          inventory: { quantityOnHand: 0, quantityReserved: 0, lowStockThreshold: 0 },
        },
      ],
    });

    const storefront = await app.request("/v1/products/consultation");
    expect(storefront.status).toBe(200);
    expect(await json(storefront)).toMatchObject({
      data: {
        id: created.data.id,
        kind: "service",
        requiresShipping: false,
        trackInventory: false,
        variants: [
          {
            sku: "CONSULT-30",
            isDefault: true,
            price: 7500,
            attributes: [],
          },
        ],
      },
    });

    const inStock = await createProduct({
      name: "Notebook",
      slug: "notebook",
      status: "active",
      variants: [
        {
          sku: "NOTEBOOK",
          price: 1200,
          attributes: [],
          inventory: { quantityOnHand: 5, quantityReserved: 1, lowStockThreshold: 1 },
        },
      ],
    });

    const filtered = await app.request("/v1/admin/products?q=note&kind=physical&stock=in_stock", {
      headers: adminHeaders,
    });
    expect(filtered.status).toBe(200);
    expect(await json(filtered)).toMatchObject({
      data: [{ id: inStock.data.id, slug: "notebook" }],
    });
  });

  test("creates and updates typed product attribute values", async () => {
    const width = await createAttribute({ name: "Width", slug: "width", valueType: "number", unit: "cm" });
    const material = await createAttribute({ name: "Material", slug: "material", valueType: "text" });

    const created = await createProduct({
      name: "Sized Shelf",
      slug: "sized-shelf",
      status: "active",
      attributes: [
        { attributeId: width.data.id, numberValue: 45.5 },
        { attributeId: material.data.id, textValue: "Oak" },
      ],
    });

    const detail = await app.request(`/v1/admin/products/${created.data.id}`, {
      headers: adminHeaders,
    });
    expect(detail.status).toBe(200);
    expect(await json(detail)).toMatchObject({
      data: {
        attributes: [
          { id: material.data.id, valueType: "text" },
          { id: width.data.id, valueType: "number", unit: "cm" },
        ],
        attributeValues: [
          {
            attribute: { id: material.data.id, slug: "material" },
            value: { textValue: "Oak" },
          },
          {
            attribute: { id: width.data.id, slug: "width", unit: "cm" },
            value: { numberValue: 45.5 },
          },
        ],
      },
    });

    const update = await jsonRequest("PATCH", `/v1/admin/products/${created.data.id}`, {
      attributes: [{ attributeId: width.data.id, numberValue: 50 }],
    });
    expect(update.status).toBe(200);
    expect(await json(update)).toMatchObject({
      data: {
        attributes: [{ id: width.data.id }],
        attributeValues: [{ attribute: { id: width.data.id }, value: { numberValue: 50 } }],
      },
    });
  });

  test("validates typed product attribute values", async () => {
    const width = await createAttribute({ name: "Width", slug: "width", valueType: "number", unit: "cm" });

    const wrongType = await jsonRequest("POST", "/v1/admin/products", {
      name: "Bad Shelf",
      slug: "bad-shelf",
      attributes: [{ attributeId: width.data.id, textValue: "wide" }],
    });
    expect(wrongType.status).toBe(422);

    const duplicate = await jsonRequest("POST", "/v1/admin/products", {
      name: "Duplicate Shelf",
      slug: "duplicate-shelf",
      attributes: [
        { attributeId: width.data.id, numberValue: 10 },
        { attributeId: width.data.id, numberValue: 11 },
      ],
    });
    expect(duplicate.status).toBe(422);
  });

  test("supports product types, required attributes, and multi-value attributes", async () => {
    const material = await createAttribute({
      name: "Material",
      slug: "material",
      valueType: "text",
      multiValue: true,
      searchable: true,
      filterable: true,
    });
    const care = await createAttribute({ name: "Care", slug: "care", valueType: "option", required: true });
    const washable = await createAttributeOption(care.data.id, { name: "Machine Wash", slug: "machine-wash" });
    const productType = await createProductType({
      name: "Apparel",
      slug: "apparel",
      kind: "physical",
      attributes: [
        { attributeId: material.data.id, sortOrder: 0 },
        { attributeId: care.data.id, required: true, sortOrder: 1 },
      ],
    });
    const productTypes = await app.request("/v1/admin/product-types", { headers: adminHeaders });
    expect(productTypes.status).toBe(200);
    expect(await json(productTypes)).toMatchObject({
      data: [{ id: productType.data.id, slug: "apparel", attributes: expect.any(Array) }],
    });

    const missingRequired = await jsonRequest("POST", "/v1/admin/products", {
      name: "Bad Hoodie",
      slug: "bad-hoodie",
      productTypeId: productType.data.id,
      attributes: [{ attributeId: material.data.id, textValue: "Cotton" }],
    });
    expect(missingRequired.status).toBe(422);

    const created = await createProduct({
      name: "Layered Hoodie",
      slug: "layered-hoodie",
      productTypeId: productType.data.id,
      attributes: [
        { attributeId: material.data.id, textValue: "Cotton", sortOrder: 0 },
        { attributeId: material.data.id, textValue: "Fleece", sortOrder: 1 },
        { attributeId: care.data.id, optionId: washable.data.id },
      ],
    });

    const detail = await app.request(`/v1/admin/products/${created.data.id}`, {
      headers: adminHeaders,
    });
    expect(detail.status).toBe(200);
    const detailBody = await json<{
      data: {
        productType: { id: string; attributes: Array<{ attribute: { id: string; multiValue?: boolean }; required?: boolean }> };
        attributeValues: Array<{ attribute: { id: string }; value: { textValue?: string; option?: { id: string } | null } }>;
      };
    }>(detail);
    expect(detailBody).toMatchObject({
      data: {
        productType: {
          id: productType.data.id,
          attributes: [
            { attribute: { id: material.data.id, multiValue: true } },
            { attribute: { id: care.data.id }, required: true },
          ],
        },
      },
    });
    expect(detailBody.data.attributeValues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          attribute: expect.objectContaining({ id: material.data.id }),
          value: expect.objectContaining({ textValue: "Cotton" }),
        }),
        expect.objectContaining({
          attribute: expect.objectContaining({ id: material.data.id }),
          value: expect.objectContaining({ textValue: "Fleece" }),
        }),
        expect.objectContaining({
          attribute: expect.objectContaining({ id: care.data.id }),
          value: expect.objectContaining({ option: expect.objectContaining({ id: washable.data.id }) }),
        }),
      ]),
    );
  });

  test("rejects the legacy attributeIds write path", async () => {
    const attribute = await createAttribute();

    const response = await jsonRequest("POST", "/v1/admin/products", {
      name: "Legacy Tee",
      slug: "legacy-tee",
      attributeIds: [attribute.data.id],
    });

    expect(response.status).toBe(422);
  });

  test("updates and archives products through admin routes", async () => {
    const created = await createProduct({
      name: "Classic Tee",
      slug: "classic-tee",
      status: "active",
    });

    const update = await jsonRequest("PATCH", `/v1/admin/products/${created.data.id}`, {
      name: "Updated Tee",
      slug: "updated-tee",
      media: [{ url: "https://cdn.example.com/updated.jpg" }],
    });
    expect(update.status).toBe(200);
    expect(await json(update)).toMatchObject({
      data: {
        id: created.data.id,
        name: "Updated Tee",
        slug: "updated-tee",
        media: [{ url: "https://cdn.example.com/updated.jpg" }],
      },
    });

    const archive = await app.request(`/v1/admin/products/${created.data.id}`, {
      method: "DELETE",
      headers: adminHeaders,
    });
    expect(archive.status).toBe(200);
    expect(await json(archive)).toMatchObject({
      data: { id: created.data.id, status: "archived" },
    });

    const storefront = await app.request("/v1/products/updated-tee");
    expect(storefront.status).toBe(404);
  });

  test("returns useful errors for conflicts and missing products", async () => {
    await createProduct({
      name: "Classic Tee",
      slug: "classic-tee",
      status: "active",
    });

    const duplicate = await jsonRequest("POST", "/v1/admin/products", {
      name: "Duplicate Tee",
      slug: "classic-tee",
      status: "active",
    });
    expect(duplicate.status).toBe(409);
    expect(await json(duplicate)).toMatchObject({
      error: { code: "PRODUCT_SLUG_CONFLICT", message: "Product slug already exists" },
    });

    const missing = await app.request("/v1/admin/products/prod_missing", { headers: adminHeaders });
    expect(missing.status).toBe(404);
    expect(await json(missing)).toMatchObject({
      error: { code: "PRODUCT_NOT_FOUND", message: "Product not found" },
    });
  });
});
