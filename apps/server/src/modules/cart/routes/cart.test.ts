import { beforeEach, describe, expect, test } from "bun:test";
import { app, resetTestDatabase } from "../../../test/setup";
import { customerHeaders, json, jsonRequest } from "../../../test/http";
import {
  createAttribute,
  createAttributeOption,
  createProduct,
} from "../../products/routes/test-helpers";

beforeEach(resetTestDatabase);

describe("cart routes", () => {
  test("creates an anonymous cart and sets the cart cookie", async () => {
    const response = await app.request("/v1/cart");

    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("ep_cart_id=");
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");

    const body = await json<{ data: { id: string; items: unknown[]; total: number } }>(response);
    expect(body.data.id.startsWith("cart_")).toBe(true);
    expect(body.data.items).toEqual([]);
    expect(body.data.total).toBe(0);
  });

  test("adds, updates, and removes cart items", async () => {
    const variant = await createSellableVariant({ quantityOnHand: 10 });
    const cartCookie = await getAnonymousCartCookie();

    const add = await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: variant.id, quantity: 2 },
      jsonHeadersWithCookie(cartCookie),
    );
    expect(add.status).toBe(200);
    const added = await json<{ data: { subtotal: number; total: number; items: { id: string; quantity: number; lineTotal: number }[] } }>(add);
    expect(added.data).toMatchObject({
      subtotal: 5000,
      total: 5000,
      items: [{ quantity: 2, lineTotal: 5000 }],
    });

    const update = await jsonRequest(
      "PATCH",
      `/v1/cart/items/${added.data.items[0]!.id}`,
      { quantity: 3 },
      jsonHeadersWithCookie(cartCookie),
    );
    expect(update.status).toBe(200);
    expect(await json(update)).toMatchObject({
      data: { subtotal: 7500, total: 7500, items: [{ quantity: 3 }] },
    });

    const removeByZero = await jsonRequest(
      "PATCH",
      `/v1/cart/items/${added.data.items[0]!.id}`,
      { quantity: 0 },
      jsonHeadersWithCookie(cartCookie),
    );
    expect(removeByZero.status).toBe(200);
    expect(await json(removeByZero)).toMatchObject({
      data: { subtotal: 0, total: 0, items: [] },
    });

    const addAgain = await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: variant.id, quantity: 1 },
      jsonHeadersWithCookie(cartCookie),
    );
    const addAgainBody = await json<{ data: { items: { id: string }[] } }>(addAgain);
    const remove = await app.request(`/v1/cart/items/${addAgainBody.data.items[0]!.id}`, {
      method: "DELETE",
      headers: jsonHeadersWithCookie(cartCookie),
    });
    expect(remove.status).toBe(200);
    expect(await json(remove)).toMatchObject({ data: { items: [] } });
  });

  test("rejects unavailable variants and insufficient stock", async () => {
    const variant = await createSellableVariant({ quantityOnHand: 1 });
    const draftVariant = await createSellableVariant({
      quantityOnHand: 1,
      productStatus: "draft",
      sku: "DRAFT-SKU",
      slug: "draft-product",
    });
    const cartCookie = await getAnonymousCartCookie();

    const missing = await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: "var_missing", quantity: 1 },
      jsonHeadersWithCookie(cartCookie),
    );
    expect(missing.status).toBe(404);
    expect(await json(missing)).toMatchObject({ error: { code: "VARIANT_NOT_FOUND" } });

    const unavailable = await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: draftVariant.id, quantity: 1 },
      jsonHeadersWithCookie(cartCookie),
    );
    expect(unavailable.status).toBe(409);
    expect(await json(unavailable)).toMatchObject({
      error: { code: "VARIANT_UNAVAILABLE_CONFLICT" },
    });

    const insufficient = await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: variant.id, quantity: 2 },
      jsonHeadersWithCookie(cartCookie),
    );
    expect(insufficient.status).toBe(409);
    expect(await json(insufficient)).toMatchObject({
      error: { code: "INSUFFICIENT_INVENTORY_CONFLICT" },
    });
  });

  test("allows backorder variants past available stock", async () => {
    const variant = await createSellableVariant({
      quantityOnHand: 0,
      inventoryPolicy: "allow_backorder",
      sku: "BACKORDER-SKU",
      slug: "backorder-product",
    });
    const cartCookie = await getAnonymousCartCookie();

    const response = await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: variant.id, quantity: 5 },
      jsonHeadersWithCookie(cartCookie),
    );

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      data: { subtotal: 12500, items: [{ quantity: 5 }] },
    });
  });

  test("creates customer carts and merges guest carts on login", async () => {
    const firstVariant = await createSellableVariant({ quantityOnHand: 10, sku: "MERGE-A" });
    const secondVariant = await createSellableVariant({
      quantityOnHand: 10,
      sku: "MERGE-B",
      slug: "merge-b",
    });
    const guestCookie = await getAnonymousCartCookie();

    await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: firstVariant.id, quantity: 1 },
      jsonHeadersWithCookie(guestCookie),
    );
    await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: secondVariant.id, quantity: 2 },
      jsonHeadersWithCookie(guestCookie),
    );

    const customerAdd = await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: firstVariant.id, quantity: 3 },
      customerHeaders,
    );
    expect(customerAdd.status).toBe(200);

    const merge = await app.request("/v1/cart", {
      headers: { ...customerHeaders, cookie: guestCookie },
    });
    expect(merge.status).toBe(200);
    const body = await json<{
      data: { userId: string; items: { variantId: string; quantity: number }[] };
    }>(merge);

    expect(body.data.userId).toBe("customer-user");
    expect(body.data.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ variantId: firstVariant.id, quantity: 4 }),
        expect.objectContaining({ variantId: secondVariant.id, quantity: 2 }),
      ]),
    );
  });

  test("persists coupon and shipping estimate placeholders", async () => {
    const cartCookie = await getAnonymousCartCookie();
    await jsonRequest("POST", "/v1/admin/promotions", {
      name: "Welcome discount",
      discountType: "fixed_amount",
      discountValue: 100,
      code: "WELCOME10",
    });

    const coupon = await jsonRequest(
      "PUT",
      "/v1/cart/coupon",
      { couponCode: "WELCOME10" },
      jsonHeadersWithCookie(cartCookie),
    );
    expect(coupon.status).toBe(200);
    expect(await json(coupon)).toMatchObject({
      data: { couponCode: "WELCOME10", discountTotal: 0 },
    });

    const address = await jsonRequest(
      "PATCH",
      "/v1/cart/shipping-address",
      { line1: "1 Market Street", city: "London", postalCode: "SW1A 1AA", country: "GB" },
      jsonHeadersWithCookie(cartCookie),
    );
    expect(address.status).toBe(200);
    expect(await json(address)).toMatchObject({
      data: { shippingAddress: { city: "London", country: "GB" }, taxTotal: 0 },
    });

    const method = await jsonRequest(
      "PATCH",
      "/v1/cart/shipping-method",
      { id: "standard", name: "Standard" },
      jsonHeadersWithCookie(cartCookie),
    );
    expect(method.status).toBe(200);
    expect(await json(method)).toMatchObject({
      data: {
        shippingMethod: { id: "standard", name: "Standard" },
        shippingTotal: 500,
        taxTotal: 100,
        total: 600,
      },
    });

    const clear = await app.request("/v1/cart/coupon", {
      method: "DELETE",
      headers: jsonHeadersWithCookie(cartCookie),
    });
    expect(clear.status).toBe(200);
    expect(await json(clear)).toMatchObject({ data: { couponCode: null, discountTotal: 0 } });
  });
});

async function createSellableVariant(input: {
  quantityOnHand: number;
  productStatus?: "draft" | "active";
  inventoryPolicy?: "deny_when_out_of_stock" | "allow_backorder";
  sku?: string;
  slug?: string;
}) {
  const attribute = await createAttribute({
    name: `Size ${input.sku ?? "SKU"}`,
    slug: `size-${input.sku ?? "sku"}`.toLowerCase(),
  });
  const option = await createAttributeOption(attribute.data.id, { name: "Small", slug: "small" });
  const product = await createProduct({
    name: `Product ${input.sku ?? "SKU"}`,
    slug: input.slug ?? `product-${input.sku ?? "sku"}`.toLowerCase(),
    status: input.productStatus ?? "active",
    variants: [
      {
        sku: input.sku ?? "CART-SKU",
        price: 2500,
        currency: "USD",
        inventoryPolicy: input.inventoryPolicy ?? "deny_when_out_of_stock",
        attributes: [{ attributeId: attribute.data.id, optionId: option.data.id }],
        inventory: {
          quantityOnHand: input.quantityOnHand,
          inventoryPolicy: input.inventoryPolicy ?? "deny_when_out_of_stock",
        },
      },
    ],
  });

  return product.data.variants[0]!;
}

async function getAnonymousCartCookie() {
  const response = await app.request("/v1/cart");
  const cookie = response.headers.get("set-cookie")?.split(";")[0];

  expect(cookie).toContain("ep_cart_id=");

  return cookie!;
}

function jsonHeadersWithCookie(cookie: string) {
  return {
    "content-type": "application/json",
    cookie,
  };
}
