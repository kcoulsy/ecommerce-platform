import { beforeEach, describe, expect, test } from "bun:test";
import { app, resetTestDatabase } from "../../../test/setup";
import { adminHeaders, json, jsonRequest } from "../../../test/http";
import { createAttribute, createCategory, createCollection, createProduct } from "./test-helpers";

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
      attributeIds: [attribute.data.id],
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
