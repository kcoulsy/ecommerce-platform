import { beforeEach, describe, expect, test } from "bun:test";
import { app, resetTestDatabase } from "../../../test/setup";
import { adminHeaders, json, jsonRequest } from "../../../test/http";
import { createCategory } from "./test-helpers";

beforeEach(resetTestDatabase);

describe("category routes", () => {
  test("creates, lists, reads, and updates categories", async () => {
    const category = await createCategory({ name: "Shirts", slug: "shirts", active: true });

    const list = await app.request("/v1/categories");
    expect(list.status).toBe(200);
    expect(await json(list)).toMatchObject({ data: [{ id: category.data.id, slug: "shirts" }] });

    const detail = await app.request("/v1/categories/shirts");
    expect(detail.status).toBe(200);
    expect(await json(detail)).toMatchObject({ data: { id: category.data.id, slug: "shirts" } });

    const adminDetail = await app.request(`/v1/admin/categories/${category.data.id}`, {
      headers: adminHeaders,
    });
    expect(adminDetail.status).toBe(200);
    expect(await json(adminDetail)).toMatchObject({
      data: { id: category.data.id, slug: "shirts" },
    });

    const update = await jsonRequest("PATCH", `/v1/admin/categories/${category.data.id}`, {
      name: "Tees",
      slug: "tees",
      active: false,
    });
    expect(update.status).toBe(200);
    expect(await json(update)).toMatchObject({ data: { slug: "tees", active: false } });

    const hidden = await app.request("/v1/categories/tees");
    expect(hidden.status).toBe(404);

    const inactiveAdminDetail = await app.request(`/v1/admin/categories/${category.data.id}`, {
      headers: adminHeaders,
    });
    expect(inactiveAdminDetail.status).toBe(200);
    expect(await json(inactiveAdminDetail)).toMatchObject({
      data: { id: category.data.id, slug: "tees", active: false },
    });
  });

  test("validates category payloads and reports slug conflicts", async () => {
    await createCategory({ name: "Shirts", slug: "shirts" });

    const invalid = await jsonRequest("POST", "/v1/admin/categories", {
      name: "",
      slug: "bad",
      sortOrder: -1,
    });
    expect(invalid.status).toBe(422);

    const duplicate = await jsonRequest("POST", "/v1/admin/categories", {
      name: "Duplicate",
      slug: "shirts",
    });
    expect(duplicate.status).toBe(409);
    expect(await json(duplicate)).toMatchObject({
      error: { code: "CATEGORY_SLUG_CONFLICT", message: "Category slug already exists" },
    });
  });
});
