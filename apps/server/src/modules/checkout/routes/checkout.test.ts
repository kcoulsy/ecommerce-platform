import { beforeEach, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { app, db, resetTestDatabase, schema } from "../../../test/setup";
import { customerHeaders, json, jsonRequest } from "../../../test/http";
import {
  createAttribute,
  createAttributeOption,
  createProduct,
} from "../../products/routes/test-helpers";

beforeEach(resetTestDatabase);

describe("checkout routes", () => {
  test("creates an anonymous checkout session from the cart cookie", async () => {
    const variant = await createSellableVariant({ quantityOnHand: 5 });
    const cartCookie = await getAnonymousCartCookie();

    await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: variant.id, quantity: 2 },
      jsonHeadersWithCookie(cartCookie),
    );

    const response = await app.request("/v1/checkout-sessions", {
      method: "POST",
      headers: jsonHeadersWithCookie(cartCookie),
    });

    expect(response.status).toBe(201);
    expect(response.headers.get("set-cookie")).toContain("ep_cart_id=");

    const body = await json<{
      data: {
        id: string;
        cartId: string;
        userId: string | null;
        status: string;
        subtotal: number;
        total: number;
        items: { variantId: string; quantity: number; reservationId: string }[];
      };
    }>(response);

    expect(body.data.id.startsWith("chk_")).toBe(true);
    expect(body.data.userId).toBeNull();
    expect(body.data.status).toBe("created");
    expect(body.data.subtotal).toBe(5000);
    expect(body.data.total).toBe(5000);
    expect(body.data.items).toEqual([
      expect.objectContaining({ variantId: variant.id, quantity: 2 }),
    ]);

    const [cart] = await db
      .select()
      .from(schema.carts)
      .where(eq(schema.carts.id, body.data.cartId));
    expect(cart!.status).toBe("checkout_started");

    const [reservation] = await db
      .select()
      .from(schema.inventoryReservations)
      .where(eq(schema.inventoryReservations.id, body.data.items[0]!.reservationId));
    expect(reservation).toMatchObject({
      variantId: variant.id,
      quantity: 2,
      status: "reserved",
      checkoutSessionId: body.data.id,
    });
  });

  test("returns an existing reusable checkout session when checkout is restarted", async () => {
    const session = await createAnonymousCheckoutSession();

    const response = await app.request("/v1/checkout-sessions", {
      method: "POST",
      headers: jsonHeadersWithCookie(session.cookie),
    });

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      data: {
        id: session.id,
        status: "created",
      },
    });
  });

  test("creates a customer checkout session from the active customer cart", async () => {
    const variant = await createSellableVariant({ quantityOnHand: 5, sku: "CUSTOMER-CHECKOUT" });

    await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: variant.id, quantity: 1 },
      customerHeaders,
    );

    const response = await app.request("/v1/checkout-sessions", {
      method: "POST",
      headers: customerHeaders,
    });

    expect(response.status).toBe(201);
    expect(await json(response)).toMatchObject({
      data: {
        userId: "customer-user",
        status: "created",
        items: [{ variantId: variant.id, quantity: 1 }],
      },
    });
  });

  test("rejects empty carts and stale unavailable variants", async () => {
    const emptyCookie = await getAnonymousCartCookie();
    const empty = await app.request("/v1/checkout-sessions", {
      method: "POST",
      headers: jsonHeadersWithCookie(emptyCookie),
    });
    expect(empty.status).toBe(409);
    expect(await json(empty)).toMatchObject({ error: { code: "EMPTY_CART_CONFLICT" } });

    const variant = await createSellableVariant({
      quantityOnHand: 3,
      sku: "STALE-CHECKOUT",
      slug: "stale-checkout",
    });
    const cartCookie = await getAnonymousCartCookie();
    await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: variant.id, quantity: 1 },
      jsonHeadersWithCookie(cartCookie),
    );
    await db
      .update(schema.products)
      .set({ status: "draft" })
      .where(eq(schema.products.id, variant.productId));

    const stale = await app.request("/v1/checkout-sessions", {
      method: "POST",
      headers: jsonHeadersWithCookie(cartCookie),
    });
    expect(stale.status).toBe(409);
    expect(await json(stale)).toMatchObject({
      error: { code: "VARIANT_UNAVAILABLE_CONFLICT" },
    });
  });

  test("reserves deny-policy inventory and preserves backorder behavior", async () => {
    const denied = await createSellableVariant({
      quantityOnHand: 2,
      sku: "DENY-CHECKOUT",
      slug: "deny-checkout",
    });
    const deniedCookie = await getAnonymousCartCookie();
    await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: denied.id, quantity: 2 },
      jsonHeadersWithCookie(deniedCookie),
    );

    const deniedCheckout = await app.request("/v1/checkout-sessions", {
      method: "POST",
      headers: jsonHeadersWithCookie(deniedCookie),
    });
    expect(deniedCheckout.status).toBe(201);

    const [deniedInventory] = await db
      .select()
      .from(schema.variantInventory)
      .where(eq(schema.variantInventory.variantId, denied.id));
    expect(deniedInventory!.quantityReserved).toBe(2);

    const backorder = await createSellableVariant({
      quantityOnHand: 0,
      inventoryPolicy: "allow_backorder",
      sku: "BACKORDER-CHECKOUT",
      slug: "backorder-checkout",
    });
    const backorderCookie = await getAnonymousCartCookie();
    await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: backorder.id, quantity: 4 },
      jsonHeadersWithCookie(backorderCookie),
    );

    const backorderCheckout = await app.request("/v1/checkout-sessions", {
      method: "POST",
      headers: jsonHeadersWithCookie(backorderCookie),
    });
    expect(backorderCheckout.status).toBe(201);

    const [backorderInventory] = await db
      .select()
      .from(schema.variantInventory)
      .where(eq(schema.variantInventory.variantId, backorder.id));
    expect(backorderInventory!.quantityReserved).toBe(4);
  });

  test("updates checkout shipping snapshots and returns idempotent payment placeholders", async () => {
    const session = await createAnonymousCheckoutSession();

    const address = await jsonRequest(
      "PATCH",
      `/v1/checkout-sessions/${session.id}/shipping-address`,
      { line1: "1 Market Street", city: "London", country: "GB" },
      jsonHeadersWithCookie(session.cookie),
    );
    expect(address.status).toBe(200);
    expect(await json(address)).toMatchObject({
      data: { status: "shipping_selected", shippingAddress: { city: "London" } },
    });

    const method = await jsonRequest(
      "PATCH",
      `/v1/checkout-sessions/${session.id}/shipping-method`,
      { id: "standard", name: "Standard" },
      jsonHeadersWithCookie(session.cookie),
    );
    expect(method.status).toBe(200);
    expect(await json(method)).toMatchObject({
      data: { status: "shipping_selected", shippingMethod: { id: "standard" } },
    });

    const first = await jsonRequest(
      "POST",
      `/v1/checkout-sessions/${session.id}/payment-intent`,
      { idempotencyKey: "payment-key-1" },
      jsonHeadersWithCookie(session.cookie),
    );
    expect(first.status).toBe(200);
    const firstBody = await json<{ data: { paymentIntentId: string } }>(first);
    expect(firstBody.data.paymentIntentId.startsWith("pi_stub_")).toBe(true);

    const second = await jsonRequest(
      "POST",
      `/v1/checkout-sessions/${session.id}/payment-intent`,
      { idempotencyKey: "payment-key-1" },
      jsonHeadersWithCookie(session.cookie),
    );
    expect(second.status).toBe(200);
    expect(await json(second)).toMatchObject({
      data: {
        status: "payment_required",
        paymentProvider: "stripe",
        paymentIntentId: firstBody.data.paymentIntentId,
      },
    });
  });

  test("rejects checkout updates after completion", async () => {
    const session = await createAnonymousCheckoutSession();
    const paymentIntentId = await createPaymentIntent(session.id, session.cookie);

    await confirmPayment(session.id, paymentIntentId);

    const address = await jsonRequest(
      "PATCH",
      `/v1/checkout-sessions/${session.id}/shipping-address`,
      { city: "London" },
      jsonHeadersWithCookie(session.cookie),
    );
    expect(address.status).toBe(409);
    expect(await json(address)).toMatchObject({
      error: { code: "CHECKOUT_SESSION_STATUS_CONFLICT" },
    });

    const payment = await jsonRequest(
      "POST",
      `/v1/checkout-sessions/${session.id}/payment-intent`,
      {},
      jsonHeadersWithCookie(session.cookie),
    );
    expect(payment.status).toBe(409);
  });

  test("refreshes stale cart item prices before checkout", async () => {
    const variant = await createSellableVariant({
      quantityOnHand: 5,
      sku: "PRICE-REFRESH",
      price: 2500,
    });
    const cartCookie = await getAnonymousCartCookie();
    await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: variant.id, quantity: 2 },
      jsonHeadersWithCookie(cartCookie),
    );

    await db.update(schema.variants).set({ price: 3000 }).where(eq(schema.variants.id, variant.id));

    const response = await app.request("/v1/checkout-sessions", {
      method: "POST",
      headers: jsonHeadersWithCookie(cartCookie),
    });

    expect(response.status).toBe(201);
    expect(await json(response)).toMatchObject({
      data: {
        subtotal: 6000,
        total: 6000,
        items: [{ unitPrice: 3000, quantity: 2 }],
      },
    });
  });

  test("protects checkout session reads by cart cookie or owning customer", async () => {
    const anonymous = await createAnonymousCheckoutSession();
    const otherCookie = await getAnonymousCartCookie();

    const anonymousRead = await app.request(`/v1/checkout-sessions/${anonymous.id}`, {
      headers: jsonHeadersWithCookie(anonymous.cookie),
    });
    expect(anonymousRead.status).toBe(200);

    const wrongCookie = await app.request(`/v1/checkout-sessions/${anonymous.id}`, {
      headers: jsonHeadersWithCookie(otherCookie),
    });
    expect(wrongCookie.status).toBe(403);

    const customerVariant = await createSellableVariant({
      quantityOnHand: 4,
      sku: "CUSTOMER-OWNER",
      slug: "customer-owner",
    });
    await jsonRequest(
      "POST",
      "/v1/cart/items",
      { variantId: customerVariant.id, quantity: 1 },
      customerHeaders,
    );
    const customerCheckout = await app.request("/v1/checkout-sessions", {
      method: "POST",
      headers: customerHeaders,
    });
    const customerBody = await json<{ data: { id: string } }>(customerCheckout);

    const customerRead = await app.request(`/v1/checkout-sessions/${customerBody.data.id}`, {
      headers: customerHeaders,
    });
    expect(customerRead.status).toBe(200);

    const anonymousForCustomer = await app.request(
      `/v1/checkout-sessions/${customerBody.data.id}`,
      {
        headers: jsonHeadersWithCookie(otherCookie),
      },
    );
    expect(anonymousForCustomer.status).toBe(403);

    const customerCartCookie = customerCheckout.headers.get("set-cookie")?.split(";")[0];
    expect(customerCartCookie).toContain("ep_cart_id=");

    const customerCartCookieRead = await app.request(
      `/v1/checkout-sessions/${customerBody.data.id}`,
      {
        headers: jsonHeadersWithCookie(customerCartCookie!),
      },
    );
    expect(customerCartCookieRead.status).toBe(200);
  });

  test("returns checkout order result for the owning anonymous cart", async () => {
    const session = await createAnonymousCheckoutSession();
    const paymentIntentId = await createPaymentIntent(session.id, session.cookie);

    const pending = await app.request(`/v1/checkout-sessions/${session.id}/order`, {
      headers: jsonHeadersWithCookie(session.cookie),
    });
    expect(pending.status).toBe(200);
    expect(await json(pending)).toMatchObject({
      data: { status: "pending", order: null },
    });

    await confirmPayment(session.id, paymentIntentId);

    const completed = await app.request(`/v1/checkout-sessions/${session.id}/order`, {
      headers: jsonHeadersWithCookie(session.cookie),
    });
    expect(completed.status).toBe(200);
    expect(await json(completed)).toMatchObject({
      data: {
        status: "completed",
        order: {
          checkoutSessionId: session.id,
          paymentIntentId,
          status: "paid",
          paymentStatus: "paid",
        },
      },
    });
  });

  test("protects checkout order result by cart cookie", async () => {
    const session = await createAnonymousCheckoutSession();
    const otherCookie = await getAnonymousCartCookie();

    const wrongCookie = await app.request(`/v1/checkout-sessions/${session.id}/order`, {
      headers: jsonHeadersWithCookie(otherCookie),
    });

    expect(wrongCookie.status).toBe(403);
  });
});

async function createAnonymousCheckoutSession() {
  const variant = await createSellableVariant({
    quantityOnHand: 5,
    sku: crypto.randomUUID().slice(0, 8),
  });
  const cookie = await getAnonymousCartCookie();
  await jsonRequest(
    "POST",
    "/v1/cart/items",
    { variantId: variant.id, quantity: 1 },
    jsonHeadersWithCookie(cookie),
  );

  const response = await app.request("/v1/checkout-sessions", {
    method: "POST",
    headers: jsonHeadersWithCookie(cookie),
  });
  const body = await json<{ data: { id: string } }>(response);

  return { id: body.data.id, cookie };
}

async function createPaymentIntent(checkoutSessionId: string, cookie: string) {
  const response = await jsonRequest(
    "POST",
    `/v1/checkout-sessions/${checkoutSessionId}/payment-intent`,
    { idempotencyKey: `payment-${checkoutSessionId}` },
    jsonHeadersWithCookie(cookie),
  );
  const body = await json<{ data: { paymentIntentId: string } }>(response);

  return body.data.paymentIntentId;
}

async function confirmPayment(checkoutSessionId: string, paymentIntentId: string) {
  return jsonRequest(
    "POST",
    "/v1/internal/payments/confirm",
    {
      checkoutSessionId,
      paymentProvider: "stripe",
      paymentIntentId,
      verifiedPaymentStatus: "paid",
      idempotencyKey: `complete-${checkoutSessionId}`,
    },
    internalPaymentHeaders,
  );
}

async function createSellableVariant(input: {
  quantityOnHand: number;
  productStatus?: "draft" | "active";
  inventoryPolicy?: "deny_when_out_of_stock" | "allow_backorder";
  sku?: string;
  slug?: string;
  price?: number;
}) {
  const suffix = input.sku ?? crypto.randomUUID().slice(0, 8);
  const attribute = await createAttribute({
    name: `Size ${suffix}`,
    slug: `size-${suffix}`.toLowerCase(),
  });
  const option = await createAttributeOption(attribute.data.id, {
    name: "Small",
    slug: `small-${suffix}`.toLowerCase(),
  });
  const product = await createProduct({
    name: `Product ${suffix}`,
    slug: input.slug ?? `product-${suffix}`.toLowerCase(),
    status: input.productStatus ?? "active",
    variants: [
      {
        sku: input.sku ?? `CHECKOUT-SKU-${suffix}`,
        price: input.price ?? 2500,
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

  return { ...product.data.variants[0]!, productId: product.data.id };
}

const internalPaymentHeaders = {
  "content-type": "application/json",
  "x-internal-payment-secret": "test-internal-payment-secret",
};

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
