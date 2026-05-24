import { beforeEach, describe, expect, test } from "bun:test";
import { app, resetTestDatabase } from "../../../test/setup";
import { adminHeaders, json, jsonRequest } from "../../../test/http";
import { createCollection, createProduct } from "./test-helpers";

beforeEach(resetTestDatabase);

describe("collection routes", () => {
  test("creates, lists, reads, and updates collections", async () => {
    const product = await createProduct({ name: "Classic Tee", slug: "classic-tee" });
    const collection = await createCollection({
      name: "Summer",
      slug: "summer",
      active: true,
      productIds: [product.data.id],
    });

    const list = await app.request("/v1/collections");
    expect(list.status).toBe(200);
    expect(await json(list)).toMatchObject({ data: [{ id: collection.data.id, slug: "summer" }] });

    const detail = await app.request("/v1/collections/summer");
    expect(detail.status).toBe(200);
    expect(await json(detail)).toMatchObject({ data: { id: collection.data.id, slug: "summer" } });

    const adminDetail = await app.request(`/v1/admin/collections/${collection.data.id}`, {
      headers: adminHeaders,
    });
    expect(adminDetail.status).toBe(200);
    expect(await json(adminDetail)).toMatchObject({
      data: { id: collection.data.id, slug: "summer" },
    });

    const update = await jsonRequest("PATCH", `/v1/admin/collections/${collection.data.id}`, {
      name: "Winter",
      slug: "winter",
      active: false,
      productIds: [],
    });
    expect(update.status).toBe(200);
    expect(await json(update)).toMatchObject({ data: { slug: "winter", active: false } });

    const hidden = await app.request("/v1/collections/winter");
    expect(hidden.status).toBe(404);

    const inactiveAdminDetail = await app.request(`/v1/admin/collections/${collection.data.id}`, {
      headers: adminHeaders,
    });
    expect(inactiveAdminDetail.status).toBe(200);
    expect(await json(inactiveAdminDetail)).toMatchObject({
      data: { id: collection.data.id, slug: "winter", active: false },
    });
  });

  test("validates collection payloads and reports slug conflicts", async () => {
    await createCollection({ name: "Summer", slug: "summer" });

    const invalid = await jsonRequest("POST", "/v1/admin/collections", {
      name: "",
      slug: "bad",
      productIds: [""],
    });
    expect(invalid.status).toBe(422);

    const duplicate = await jsonRequest("POST", "/v1/admin/collections", {
      name: "Duplicate",
      slug: "summer",
    });
    expect(duplicate.status).toBe(409);
    expect(await json(duplicate)).toMatchObject({
      error: { code: "COLLECTION_SLUG_CONFLICT", message: "Collection slug already exists" },
    });
  });
});
