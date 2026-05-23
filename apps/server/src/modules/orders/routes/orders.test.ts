import { beforeEach, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { app, db, resetTestDatabase, schema } from "../../../test/setup";
import { adminHeaders, customerHeaders, json, jsonRequest } from "../../../test/http";
import {
  createAttribute,
  createAttributeOption,
  createProduct,
  createVariant,
} from "../../products/routes/test-helpers";

beforeEach(resetTestDatabase);

describe("order routes", () => {
  test("confirms a trusted payment into an order and commits inventory", async () => {
    const variant = await createSellableVariant({ quantityOnHand: 5, sku: "ORDER-CUSTOMER" });
    const checkout = await createCustomerCheckout(variant.id, 2);
    const paymentIntentId = await createPaymentIntent(checkout.id);

    const response = await confirmPayment(checkout.id, paymentIntentId, "complete-customer-order");

    expect(response.response.status).toBe(201);
    const body = await json<{
      data: {
        id: string;
        orderNumber: string;
        userId: string;
        status: string;
        paymentStatus: string;
        fulfillmentStatus: string;
        total: number;
        items: { variantId: string; quantity: number; reservationId: string }[];
      };
    }>(response.response);

    expect(body.data.id.startsWith("ord_")).toBe(true);
    expect(body.data.orderNumber).toContain("EP-");
    expect(body.data).toMatchObject({
      userId: "customer-user",
      status: "paid",
      paymentStatus: "paid",
      fulfillmentStatus: "unfulfilled",
      total: 5000,
      items: [{ variantId: variant.id, quantity: 2 }],
    });

    const [reservation] = await db
      .select()
      .from(schema.inventoryReservations)
      .where(eq(schema.inventoryReservations.id, body.data.items[0]!.reservationId));
    expect(reservation).toMatchObject({
      status: "committed",
      orderId: body.data.id,
    });

    const [inventory] = await db
      .select()
      .from(schema.variantInventory)
      .where(eq(schema.variantInventory.variantId, variant.id));
    expect(inventory).toMatchObject({
      quantityOnHand: 3,
      quantityReserved: 0,
    });

    const [checkoutRow] = await db
      .select()
      .from(schema.checkoutSessions)
      .where(eq(schema.checkoutSessions.id, checkout.id));
    expect(checkoutRow!.status).toBe("completed");

    const [cart] = await db.select().from(schema.carts).where(eq(schema.carts.id, checkout.cartId));
    expect(cart!.status).toBe("completed");
  });

  test("returns the existing order when trusted payment confirmation is retried", async () => {
    const variant = await createSellableVariant({ quantityOnHand: 5, sku: "ORDER-IDEMPOTENT" });
    const checkout = await createCustomerCheckout(variant.id, 1);
    const paymentIntentId = await createPaymentIntent(checkout.id);

    const first = await completeCheckout(checkout.id, paymentIntentId, "complete-idempotent");
    const second = await completeCheckout(checkout.id, paymentIntentId, "complete-idempotent");

    expect(second.status).toBe(201);
    expect(second).toMatchObject({
      id: first.id,
      orderNumber: first.orderNumber,
      items: [{ variantId: variant.id, quantity: 1 }],
    });

    const rows = await db.select().from(schema.orders);
    expect(rows).toHaveLength(1);
  });

  test("protects customer order reads and lists current orders", async () => {
    const variant = await createSellableVariant({ quantityOnHand: 3, sku: "ORDER-OWNER" });
    const checkout = await createCustomerCheckout(variant.id, 1);
    const paymentIntentId = await createPaymentIntent(checkout.id);
    const order = await completeCheckout(checkout.id, paymentIntentId, "complete-owner");

    const owned = await app.request(`/v1/orders/${order.id}`, { headers: customerHeaders });
    expect(owned.status).toBe(200);

    const anonymous = await app.request(`/v1/orders/${order.id}`);
    expect(anonymous.status).toBe(403);

    const list = await app.request("/v1/me/orders", { headers: customerHeaders });
    expect(list.status).toBe(200);
    expect(await json(list)).toMatchObject({
      data: [{ id: order.id, orderNumber: order.orderNumber, itemCount: 1 }],
    });
  });

  test("allows admins to list, read, and update order statuses", async () => {
    const variant = await createSellableVariant({ quantityOnHand: 3, sku: "ORDER-ADMIN" });
    const checkout = await createCustomerCheckout(variant.id, 1);
    const paymentIntentId = await createPaymentIntent(checkout.id);
    const order = await completeCheckout(checkout.id, paymentIntentId, "complete-admin");

    const list = await app.request("/v1/admin/orders", { headers: adminHeaders });
    expect(list.status).toBe(200);
    expect(await json(list)).toMatchObject({
      data: [{ id: order.id, status: "paid" }],
    });

    const read = await app.request(`/v1/admin/orders/${order.id}`, { headers: adminHeaders });
    expect(read.status).toBe(200);

    const update = await jsonRequest(
      "PATCH",
      `/v1/admin/orders/${order.id}/status`,
      { status: "processing", fulfillmentStatus: "partially_fulfilled" },
      adminHeaders,
    );
    expect(update.status).toBe(200);
    expect(await json(update)).toMatchObject({
      data: {
        status: "processing",
        fulfillmentStatus: "partially_fulfilled",
        events: [
          { type: "order.created" },
          { type: "order.status_updated", actorId: "admin-user" },
        ],
      },
    });
  });

  test("prevents customers from completing checkout directly", async () => {
    const variant = await createSellableVariant({ quantityOnHand: 3, sku: "ORDER-NOT-READY" });
    const checkout = await createCustomerCheckout(variant.id, 1);

    const response = await jsonRequest(
      "POST",
      `/v1/checkout-sessions/${checkout.id}/complete`,
      {
        paymentProvider: "stripe",
        paymentIntentId: "pi_missing",
      },
      customerHeaders,
    );

    expect(response.status).toBe(404);
  });

  test("rejects untrusted or failed payment confirmations", async () => {
    const variant = await createSellableVariant({ quantityOnHand: 3, sku: "ORDER-UNTRUSTED" });
    const checkout = await createCustomerCheckout(variant.id, 1);
    const paymentIntentId = await createPaymentIntent(checkout.id);

    const missingSecret = await jsonRequest(
      "POST",
      "/v1/internal/payments/confirm",
      {
        checkoutSessionId: checkout.id,
        paymentProvider: "stripe",
        paymentIntentId,
        verifiedPaymentStatus: "paid",
      },
      customerHeaders,
    );
    expect(missingSecret.status).toBe(403);

    const failed = await jsonRequest(
      "POST",
      "/v1/internal/payments/confirm",
      {
        checkoutSessionId: checkout.id,
        paymentProvider: "stripe",
        paymentIntentId,
        verifiedPaymentStatus: "failed",
      },
      internalPaymentHeaders,
    );
    expect(failed.status).toBe(403);
  });
});

async function createCustomerCheckout(variantId: string, quantity: number) {
  await jsonRequest("POST", "/v1/cart/items", { variantId, quantity }, customerHeaders);

  const response = await app.request("/v1/checkout-sessions", {
    method: "POST",
    headers: customerHeaders,
  });
  const body = await json<{ data: { id: string; cartId: string } }>(response);

  return body.data;
}

async function createPaymentIntent(checkoutSessionId: string) {
  const response = await jsonRequest(
    "POST",
    `/v1/checkout-sessions/${checkoutSessionId}/payment-intent`,
    { idempotencyKey: `payment-${checkoutSessionId}` },
    customerHeaders,
  );
  const body = await json<{ data: { paymentIntentId: string } }>(response);

  return body.data.paymentIntentId;
}

async function completeCheckout(
  checkoutSessionId: string,
  paymentIntentId: string,
  idempotencyKey: string,
) {
  const { response } = await confirmPayment(checkoutSessionId, paymentIntentId, idempotencyKey);
  const body = await json<{
    data: {
      id: string;
      orderNumber: string;
      items: { variantId: string; quantity: number }[];
    };
  }>(response);

  return { ...body.data, status: response.status };
}

async function confirmPayment(
  checkoutSessionId: string,
  paymentIntentId: string,
  idempotencyKey?: string,
) {
  const response = await jsonRequest(
    "POST",
    "/v1/internal/payments/confirm",
    {
      checkoutSessionId,
      paymentProvider: "stripe",
      paymentIntentId,
      verifiedPaymentStatus: "paid",
      idempotencyKey,
    },
    internalPaymentHeaders,
  );

  return { response };
}

const internalPaymentHeaders = {
  "content-type": "application/json",
  "x-internal-payment-secret": "test-internal-payment-secret",
};

async function createSellableVariant(input: {
  quantityOnHand: number;
  productStatus?: "draft" | "active";
  inventoryPolicy?: "deny_when_out_of_stock" | "allow_backorder";
  sku?: string;
  slug?: string;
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
    attributeIds: [attribute.data.id],
  });
  const variant = await createVariant(product.data.id, {
    sku: input.sku ?? `ORDER-SKU-${suffix}`,
    price: 2500,
    currency: "USD",
    inventoryPolicy: input.inventoryPolicy ?? "deny_when_out_of_stock",
    attributes: [{ attributeId: attribute.data.id, optionId: option.data.id }],
    inventory: {
      quantityOnHand: input.quantityOnHand,
      inventoryPolicy: input.inventoryPolicy ?? "deny_when_out_of_stock",
    },
  });

  return { ...variant.data.variants[0]!, productId: product.data.id };
}
