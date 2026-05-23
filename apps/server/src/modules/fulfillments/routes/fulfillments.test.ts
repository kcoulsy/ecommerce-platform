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

describe("fulfillment routes", () => {
  test("creates partial and full fulfillments for order items", async () => {
    const variant = await createSellableVariant({ quantityOnHand: 5, sku: "FULFILL-CREATE" });
    const order = await createPaidOrder(variant.id, 3, "fulfillment-create");
    const item = order.items[0]!;

    const partialResponse = await jsonRequest(
      "POST",
      `/v1/admin/orders/${order.id}/fulfillments`,
      {
        carrier: "UPS",
        trackingNumber: "1Z999",
        items: [{ orderItemId: item.id, quantity: 1 }],
      },
      adminHeaders,
    );

    expect(partialResponse.status).toBe(201);
    const partial = await json<{
      data: {
        id: string;
        orderId: string;
        status: string;
        carrier: string;
        trackingNumber: string;
        items: { orderItemId: string; quantity: number }[];
      };
    }>(partialResponse);
    expect(partial.data).toMatchObject({
      orderId: order.id,
      status: "shipped",
      carrier: "UPS",
      trackingNumber: "1Z999",
      items: [{ orderItemId: item.id, quantity: 1 }],
    });
    let events = await db
      .select()
      .from(schema.orderEvents)
      .where(eq(schema.orderEvents.orderId, order.id));
    expect(events).toContainEqual(
      expect.objectContaining({
        type: "fulfillment.created",
        actorId: "admin-user",
      }),
    );

    let [orderRow] = await db.select().from(schema.orders).where(eq(schema.orders.id, order.id));
    let [itemRow] = await db
      .select()
      .from(schema.orderItems)
      .where(eq(schema.orderItems.id, item.id));
    expect(orderRow!.fulfillmentStatus).toBe("partially_fulfilled");
    expect(itemRow!.quantityFulfilled).toBe(1);

    const fullResponse = await jsonRequest(
      "POST",
      `/v1/admin/orders/${order.id}/fulfillments`,
      { items: [{ orderItemId: item.id, quantity: 2 }] },
      adminHeaders,
    );

    expect(fullResponse.status).toBe(201);
    [orderRow] = await db.select().from(schema.orders).where(eq(schema.orders.id, order.id));
    [itemRow] = await db.select().from(schema.orderItems).where(eq(schema.orderItems.id, item.id));
    expect(orderRow!.fulfillmentStatus).toBe("fulfilled");
    expect(itemRow!.quantityFulfilled).toBe(3);

    const listResponse = await app.request(`/v1/admin/orders/${order.id}/fulfillments`, {
      headers: adminHeaders,
    });
    expect(listResponse.status).toBe(200);
    expect(await json(listResponse)).toMatchObject({
      data: [{ id: partial.data.id }, { orderId: order.id }],
    });
  });

  test("prevents over-fulfilling order lines", async () => {
    const variant = await createSellableVariant({ quantityOnHand: 2, sku: "FULFILL-OVER" });
    const order = await createPaidOrder(variant.id, 1, "fulfillment-over");
    const item = order.items[0]!;

    const response = await jsonRequest(
      "POST",
      `/v1/admin/orders/${order.id}/fulfillments`,
      { items: [{ orderItemId: item.id, quantity: 2 }] },
      adminHeaders,
    );

    expect(response.status).toBe(409);
    expect(await json(response)).toMatchObject({
      error: { code: "FULFILLMENT_QUANTITY_CONFLICT" },
    });
  });

  test("updates tracking details and cancels fulfillments", async () => {
    const variant = await createSellableVariant({ quantityOnHand: 2, sku: "FULFILL-CANCEL" });
    const order = await createPaidOrder(variant.id, 1, "fulfillment-cancel");
    const item = order.items[0]!;

    const createResponse = await jsonRequest(
      "POST",
      `/v1/admin/orders/${order.id}/fulfillments`,
      { items: [{ orderItemId: item.id, quantity: 1 }] },
      adminHeaders,
    );
    const created = await json<{ data: { id: string } }>(createResponse);

    const updateResponse = await jsonRequest(
      "PATCH",
      `/v1/admin/fulfillments/${created.data.id}`,
      { carrier: "FedEx", trackingUrl: "https://tracking.example/abc" },
      adminHeaders,
    );
    expect(updateResponse.status).toBe(200);
    expect(await json(updateResponse)).toMatchObject({
      data: { carrier: "FedEx", trackingUrl: "https://tracking.example/abc" },
    });

    const cancelResponse = await jsonRequest(
      "POST",
      `/v1/admin/fulfillments/${created.data.id}/cancel`,
      {},
      adminHeaders,
    );
    expect(cancelResponse.status).toBe(200);
    expect(await json(cancelResponse)).toMatchObject({
      data: { status: "cancelled" },
    });
    const events = await db
      .select()
      .from(schema.orderEvents)
      .where(eq(schema.orderEvents.orderId, order.id));
    expect(events).toContainEqual(
      expect.objectContaining({
        type: "fulfillment.cancelled",
        actorId: "admin-user",
      }),
    );

    const [orderRow] = await db.select().from(schema.orders).where(eq(schema.orders.id, order.id));
    const [itemRow] = await db
      .select()
      .from(schema.orderItems)
      .where(eq(schema.orderItems.id, item.id));
    expect(orderRow!.fulfillmentStatus).toBe("unfulfilled");
    expect(itemRow!.quantityFulfilled).toBe(0);

    const secondCancel = await jsonRequest(
      "POST",
      `/v1/admin/fulfillments/${created.data.id}/cancel`,
      {},
      adminHeaders,
    );
    expect(secondCancel.status).toBe(409);
  });

  test("requires admin access", async () => {
    const variant = await createSellableVariant({ quantityOnHand: 1, sku: "FULFILL-AUTH" });
    const order = await createPaidOrder(variant.id, 1, "fulfillment-auth");

    const response = await app.request(`/v1/admin/orders/${order.id}/fulfillments`, {
      headers: customerHeaders,
    });

    expect(response.status).toBe(403);
  });
});

async function createPaidOrder(variantId: string, quantity: number, suffix: string) {
  await jsonRequest("POST", "/v1/cart/items", { variantId, quantity }, customerHeaders);

  const checkoutResponse = await app.request("/v1/checkout-sessions", {
    method: "POST",
    headers: customerHeaders,
  });
  const checkout = await json<{ data: { id: string } }>(checkoutResponse);

  const paymentResponse = await jsonRequest(
    "POST",
    `/v1/checkout-sessions/${checkout.data.id}/payment-intent`,
    { idempotencyKey: `payment-${suffix}` },
    customerHeaders,
  );
  const payment = await json<{ data: { paymentIntentId: string } }>(paymentResponse);

  const completeResponse = await jsonRequest(
    "POST",
    "/v1/internal/payments/confirm",
    {
      checkoutSessionId: checkout.data.id,
      paymentProvider: "stripe",
      paymentIntentId: payment.data.paymentIntentId,
      verifiedPaymentStatus: "paid",
      idempotencyKey: `complete-${suffix}`,
    },
    internalPaymentHeaders,
  );
  const order = await json<{
    data: {
      id: string;
      items: { id: string; quantity: number; quantityFulfilled: number }[];
    };
  }>(completeResponse);

  return order.data;
}

const internalPaymentHeaders = {
  "content-type": "application/json",
  "x-internal-payment-secret": "test-internal-payment-secret",
};

async function createSellableVariant(input: { quantityOnHand: number; sku: string }) {
  const suffix = input.sku;
  const attribute = await createAttribute({
    name: `Fulfillment Size ${suffix}`,
    slug: `fulfillment-size-${suffix}`.toLowerCase(),
  });
  const option = await createAttributeOption(attribute.data.id, {
    name: "Small",
    slug: `fulfillment-small-${suffix}`.toLowerCase(),
  });
  const product = await createProduct({
    name: `Fulfillment Product ${suffix}`,
    slug: `fulfillment-product-${suffix}`.toLowerCase(),
    status: "active",
    attributeIds: [attribute.data.id],
  });
  const variant = await createVariant(product.data.id, {
    sku: input.sku,
    price: 2500,
    currency: "USD",
    inventoryPolicy: "deny_when_out_of_stock",
    attributes: [{ attributeId: attribute.data.id, optionId: option.data.id }],
    inventory: {
      quantityOnHand: input.quantityOnHand,
      inventoryPolicy: "deny_when_out_of_stock",
    },
  });

  return { ...variant.data.variants[0]!, productId: product.data.id };
}
