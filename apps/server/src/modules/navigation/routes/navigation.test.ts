import { beforeEach, describe, expect, test } from "bun:test";
import { app, resetTestDatabase } from "../../../test/setup";
import { anonymousJsonHeaders, json, jsonRequest } from "../../../test/http";

beforeEach(resetTestDatabase);

describe("navigation routes", () => {
  test("creates, lists, reads, and updates navigation menus", async () => {
    const create = await createNavigationMenu({
      handle: "header",
      location: "header",
      title: "Header",
    });

    const list = await app.request("/v1/admin/navigation", {
      headers: { "x-test-user-id": "admin-user" },
    });
    expect(list.status).toBe(200);
    expect(await json(list)).toMatchObject({
      data: [{ id: create.data.id, handle: "header", location: "header" }],
    });

    const detail = await app.request(`/v1/admin/navigation/${create.data.id}`, {
      headers: { "x-test-user-id": "admin-user" },
    });
    expect(detail.status).toBe(200);
    expect(await json(detail)).toMatchObject({
      data: { id: create.data.id, links: [], groups: [] },
    });

    const update = await jsonRequest("PATCH", `/v1/admin/navigation/${create.data.id}`, {
      title: "Main Header",
      handle: "main-header",
      active: false,
    });
    expect(update.status).toBe(200);
    expect(await json(update)).toMatchObject({
      data: { handle: "main-header", title: "Main Header", active: false },
    });

    const hidden = await app.request("/v1/navigation/main-header");
    expect(hidden.status).toBe(404);
  });

  test("replaces and reads a header mega-menu structure", async () => {
    const menu = await createNavigationMenu({
      handle: "header",
      location: "header",
      title: "Header",
    });

    const category = await createCategory({ name: "Shirts", slug: "shirts" });

    const replace = await jsonRequest("PUT", `/v1/admin/navigation/${menu.data.id}/structure`, {
      links: [
        {
          label: "Shop",
          url: "/shop",
          sortOrder: 1,
          groups: [
            {
              title: "Categories",
              sortOrder: 1,
              links: [
                {
                  label: "Shirts",
                  targetType: "category",
                  targetId: category.data.id,
                  sortOrder: 1,
                },
                {
                  label: "Hidden",
                  url: "/hidden",
                  active: false,
                  sortOrder: 2,
                },
              ],
            },
          ],
        },
      ],
    });
    expect(replace.status).toBe(200);
    expect(await json(replace)).toMatchObject({
      data: {
        links: [
          {
            label: "Shop",
            groups: [
              {
                title: "Categories",
                links: [
                  { label: "Shirts", targetType: "category", targetId: category.data.id },
                  { label: "Hidden", active: false },
                ],
              },
            ],
          },
        ],
      },
    });

    const storefront = await app.request("/v1/navigation/header");
    expect(storefront.status).toBe(200);
    expect(await json(storefront)).toMatchObject({
      data: {
        links: [
          {
            label: "Shop",
            groups: [
              {
                title: "Categories",
                links: [{ label: "Shirts", targetType: "category", targetId: "shirts" }],
              },
            ],
          },
        ],
      },
    });
  });

  test("reads storefront navigation by header location when handle differs", async () => {
    const menu = await createNavigationMenu({
      handle: "main-menu",
      location: "header",
      title: "Main Menu",
    });

    const replace = await jsonRequest("PUT", `/v1/admin/navigation/${menu.data.id}/structure`, {
      links: [{ label: "New Arrivals", url: "/new", sortOrder: 1 }],
    });
    expect(replace.status).toBe(200);

    const storefront = await app.request("/v1/navigation/header");
    expect(storefront.status).toBe(200);
    expect(await json(storefront)).toMatchObject({
      data: {
        handle: "main-menu",
        location: "header",
        links: [{ label: "New Arrivals", url: "/new" }],
      },
    });
  });

  test("replaces and reads a footer column structure", async () => {
    const menu = await createNavigationMenu({
      handle: "footer",
      location: "footer",
      title: "Footer",
    });

    const replace = await jsonRequest("PUT", `/v1/admin/navigation/${menu.data.id}/structure`, {
      groups: [
        {
          title: "Support",
          sortOrder: 1,
          links: [
            { label: "Contact", url: "/contact", sortOrder: 1 },
            { label: "Returns", url: "/returns", sortOrder: 2 },
          ],
        },
      ],
    });
    expect(replace.status).toBe(200);

    const storefront = await app.request("/v1/navigation/footer");
    expect(storefront.status).toBe(200);
    expect(await json(storefront)).toMatchObject({
      data: {
        links: [],
        groups: [
          {
            title: "Support",
            links: [{ label: "Contact" }, { label: "Returns" }],
          },
        ],
      },
    });
  });

  test("validates payloads, duplicate handles, targets, and admin access", async () => {
    const menu = await createNavigationMenu({
      handle: "header",
      location: "header",
      title: "Header",
    });

    const duplicate = await jsonRequest("POST", "/v1/admin/navigation", {
      handle: "header",
      location: "footer",
      title: "Duplicate",
    });
    expect(duplicate.status).toBe(409);
    expect(await json(duplicate)).toMatchObject({
      error: { code: "NAVIGATION_HANDLE_CONFLICT" },
    });

    const invalid = await jsonRequest("PUT", `/v1/admin/navigation/${menu.data.id}/structure`, {
      links: [{ label: "Broken" }],
    });
    expect(invalid.status).toBe(422);

    const missingTarget = await jsonRequest(
      "PUT",
      `/v1/admin/navigation/${menu.data.id}/structure`,
      {
        links: [
          {
            label: "Missing",
            targetType: "category",
            targetId: "cat_missing",
          },
        ],
      },
    );
    expect(missingTarget.status).toBe(404);
    expect(await json(missingTarget)).toMatchObject({
      error: { code: "NAVIGATION_TARGET_NOT_FOUND" },
    });

    const anonymous = await app.request("/v1/admin/navigation", {
      headers: anonymousJsonHeaders,
    });
    expect(anonymous.status).toBe(401);
  });
});

async function createNavigationMenu(input: Record<string, unknown>) {
  const response = await jsonRequest("POST", "/v1/admin/navigation", input);
  expect(response.status).toBe(201);

  return json<{ data: { id: string; handle: string } }>(response);
}

async function createCategory(input: Record<string, unknown>) {
  const response = await jsonRequest("POST", "/v1/admin/categories", input);
  expect(response.status).toBe(201);

  return json<{ data: { id: string; slug: string } }>(response);
}
