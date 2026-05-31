import { beforeEach, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { app, db, resetTestDatabase, schema } from "../../../test/setup";
import { customerHeaders, json, jsonRequest } from "../../../test/http";
import { createProduct } from "../../products/routes/test-helpers";

beforeEach(resetTestDatabase);

describe("download routes", () => {
  test("lists entitlements for the current customer and redeems a download token", async () => {
    const product = await createProduct({
      name: "Digital Album",
      slug: "digital-album",
      kind: "digital",
      status: "active",
      requiresShipping: false,
      trackInventory: false,
      digitalAssets: [
        {
          name: "Album ZIP",
          url: "https://cdn.example.com/album.zip",
          deliveryType: "download",
          maxDownloads: 2,
        },
      ],
      variants: [
        {
          sku: "ALBUM-DIGITAL",
          price: 1200,
          currency: "USD",
          inventory: {
            quantityOnHand: 0,
            quantityReserved: 0,
            inventoryPolicy: "allow_backorder",
            lowStockThreshold: 0,
          },
        },
      ],
    });

    const variantId = product.data.variants[0]!.id;
    await jsonRequest("POST", "/v1/cart/items", { variantId, quantity: 1 }, customerHeaders);
    const checkout = await createCheckoutSession();
    const paymentIntentId = await createPaymentIntent(checkout.id);
    const order = await completeCheckout(checkout.id, paymentIntentId);

    const list = await app.request("/v1/me/downloads", { headers: customerHeaders });
    expect(list.status).toBe(200);
    const listBody = await json<{
      data: Array<{ accessToken: string; orderId: string; assetName: string; downloadCount: number }>;
    }>(list);
    expect(listBody.data).toHaveLength(1);
    expect(listBody.data[0]).toMatchObject({
      orderId: order.id,
      assetName: "Album ZIP",
      downloadCount: 0,
    });

    const filtered = await app.request(`/v1/me/downloads?orderId=${order.id}`, {
      headers: customerHeaders,
    });
    expect(filtered.status).toBe(200);
    const filteredBody = await json<{ data: unknown[] }>(filtered);
    expect(filteredBody.data).toHaveLength(1);

    const token = listBody.data[0]!.accessToken;
    const redeem = await app.request(`/v1/downloads/${token}`, {
      headers: customerHeaders,
      redirect: "manual",
    });
    expect(redeem.status).toBe(302);
    expect(redeem.headers.get("location")).toBe("https://cdn.example.com/album.zip");

    const [entitlement] = await db
      .select()
      .from(schema.orderEntitlements)
      .where(eq(schema.orderEntitlements.accessToken, token));
    expect(entitlement?.downloadCount).toBe(1);
  });
});

async function createCheckoutSession() {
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

async function completeCheckout(checkoutSessionId: string, paymentIntentId: string) {
  const response = await jsonRequest(
    "POST",
    "/v1/internal/payments/confirm",
    {
      checkoutSessionId,
      paymentProvider: "stripe",
      paymentIntentId,
      verifiedPaymentStatus: "paid",
      idempotencyKey: `complete-${checkoutSessionId}`,
    },
    {
      "content-type": "application/json",
      "x-internal-payment-secret": "test-internal-payment-secret",
    },
  );
  const body = await json<{ data: { id: string } }>(response);
  return body.data;
}
