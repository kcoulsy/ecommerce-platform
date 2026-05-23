import {
  inventoryReservations,
  searchIndexJobs,
  variantInventory,
} from "@ecommerce-platform/db/schema";
import { beforeEach, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { app, db, resetTestDatabase } from "../../../test/setup";
import { adminHeaders, customerHeaders, json, jsonRequest } from "../../../test/http";
import {
  createAttribute,
  createAttributeOption,
  createProduct,
  createVariant,
} from "../../products/routes/test-helpers";

const {
  commitReservation,
  getAvailableStock,
  releaseExpiredReservations,
  releaseReservation,
  reserveStock,
} = await import("../index");

beforeEach(resetTestDatabase);

async function createInventoryFixture(
  inventory: Record<string, unknown> = {
    quantityOnHand: 8,
    quantityReserved: 2,
    lowStockThreshold: 2,
  },
) {
  const suffix = crypto.randomUUID().slice(0, 8);
  const attribute = await createAttribute({ name: `Size ${suffix}`, slug: `size-${suffix}` });
  const option = await createAttributeOption(attribute.data.id, {
    name: `Small ${suffix}`,
    slug: `small-${suffix}`,
  });
  const product = await createProduct({
    name: `Classic Tee ${suffix}`,
    slug: `classic-tee-${suffix}`,
    status: "active",
    attributeIds: [attribute.data.id],
  });
  const variantProduct = await createVariant(product.data.id, {
    sku: `TEE-S-${suffix}`,
    price: 2500,
    currency: "USD",
    attributes: [{ attributeId: attribute.data.id, optionId: option.data.id }],
    inventory,
  });

  return {
    productId: product.data.id,
    variantId: variantProduct.data.variants[0]!.id,
  };
}

describe("inventory routes", () => {
  test("lists, reads, updates, and adjusts admin inventory", async () => {
    const { productId, variantId } = await createInventoryFixture();

    const list = await app.request("/v1/admin/inventory", { headers: adminHeaders });
    expect(list.status).toBe(200);
    expect(await json(list)).toMatchObject({
      data: [
        {
          variantId,
          quantityOnHand: 8,
          quantityReserved: 2,
          available: 6,
          variant: { id: variantId },
          product: { id: productId },
        },
      ],
    });

    const detail = await app.request(`/v1/admin/inventory/${variantId}`, { headers: adminHeaders });
    expect(detail.status).toBe(200);
    expect(await json(detail)).toMatchObject({
      data: { variantId, quantityOnHand: 8, available: 6 },
    });

    const legacyDetail = await app.request(`/v1/admin/variants/${variantId}/inventory`, {
      headers: adminHeaders,
    });
    expect(legacyDetail.status).toBe(200);
    expect(await json(legacyDetail)).toMatchObject({
      data: { variantId, quantityOnHand: 8, available: 6 },
    });

    const invalid = await jsonRequest("PATCH", `/v1/admin/inventory/${variantId}`, {
      quantityOnHand: -1,
    });
    expect(invalid.status).toBe(422);

    const updated = await jsonRequest("PATCH", `/v1/admin/inventory/${variantId}`, {
      quantityOnHand: 10,
      lowStockThreshold: 3,
    });
    expect(updated.status).toBe(200);
    expect(await json(updated)).toMatchObject({
      data: { variantId, quantityOnHand: 10, quantityReserved: 2, available: 8 },
    });

    const adjustment = await jsonRequest("POST", `/v1/admin/inventory/${variantId}/adjustments`, {
      delta: -4,
      reason: "cycle_count",
      note: "Cycle count correction",
    });
    expect(adjustment.status).toBe(201);
    expect(await json(adjustment)).toMatchObject({
      data: {
        inventory: { variantId, quantityOnHand: 6, quantityReserved: 2, available: 4 },
        adjustment: {
          variantId,
          delta: -4,
          reason: "cycle_count",
          actorId: "admin-user",
          quantityOnHandBefore: 10,
          quantityOnHandAfter: 6,
        },
      },
    });

    const jobs = await db
      .select()
      .from(searchIndexJobs)
      .where(eq(searchIndexJobs.relatedVariantId, variantId));
    expect(jobs.filter((job) => job.jobType === "variant_reindex").length).toBeGreaterThanOrEqual(
      3,
    );
  });

  test("protects admin inventory routes and returns not found for missing variants", async () => {
    const anonymous = await app.request("/v1/admin/inventory");
    expect(anonymous.status).toBe(401);

    const customer = await app.request("/v1/admin/inventory", { headers: customerHeaders });
    expect(customer.status).toBe(403);

    const missing = await app.request("/v1/admin/inventory/var_missing", { headers: adminHeaders });
    expect(missing.status).toBe(404);
    expect(await json(missing)).toMatchObject({
      error: { code: "VARIANT_NOT_FOUND" },
    });
  });

  test("honors explicit lowStock=false query values", async () => {
    const stocked = await createInventoryFixture({
      quantityOnHand: 8,
      quantityReserved: 0,
      lowStockThreshold: 2,
    });
    const lowStock = await createInventoryFixture({
      quantityOnHand: 2,
      quantityReserved: 1,
      lowStockThreshold: 1,
    });

    const filtered = await app.request("/v1/admin/inventory?lowStock=true", {
      headers: adminHeaders,
    });
    expect(filtered.status).toBe(200);
    expect(await json(filtered)).toMatchObject({
      data: [{ variantId: lowStock.variantId }],
    });

    const unfiltered = await app.request("/v1/admin/inventory?lowStock=false", {
      headers: adminHeaders,
    });
    expect(unfiltered.status).toBe(200);
    expect(await json(unfiltered)).toMatchObject({
      data: [{ variantId: stocked.variantId }, { variantId: lowStock.variantId }],
    });
  });
});

describe("inventory reservations", () => {
  test("reserves, releases, commits, and reports available stock", async () => {
    const { variantId } = await createInventoryFixture({ quantityOnHand: 5, quantityReserved: 0 });

    const reservation = await reserveStock({
      variantId,
      quantity: 3,
      checkoutSessionId: "chk_1",
      idempotencyKey: "reserve-1",
    });
    expect(reservation.status).toBe("reserved");
    expect(await getAvailableStock(variantId)).toMatchObject({ available: 2 });

    const duplicate = await reserveStock({
      variantId,
      quantity: 3,
      checkoutSessionId: "chk_1",
      idempotencyKey: "reserve-1",
    });
    expect(duplicate.id).toBe(reservation.id);
    expect(await getAvailableStock(variantId)).toMatchObject({ quantityReserved: 3 });

    const released = await releaseReservation(reservation.id);
    expect(released.status).toBe("released");
    expect(await getAvailableStock(variantId)).toMatchObject({ available: 5 });

    const commitTarget = await reserveStock({
      variantId,
      quantity: 2,
      idempotencyKey: "reserve-2",
    });
    const committed = await commitReservation(commitTarget.id);
    expect(committed.status).toBe("committed");
    expect(await getAvailableStock(variantId)).toMatchObject({
      quantityOnHand: 3,
      quantityReserved: 0,
      available: 3,
    });
  });

  test("prevents oversell for deny policy and allows backorders", async () => {
    const denied = await createInventoryFixture({ quantityOnHand: 2, quantityReserved: 0 });

    await expect(
      reserveStock({ variantId: denied.variantId, quantity: 3, idempotencyKey: "deny-oversell" }),
    ).rejects.toThrow("Insufficient inventory available");

    const backorder = await createInventoryFixture({
      quantityOnHand: 1,
      quantityReserved: 0,
      inventoryPolicy: "allow_backorder",
    });
    const reservation = await reserveStock({
      variantId: backorder.variantId,
      quantity: 5,
      idempotencyKey: "backorder-1",
    });
    expect(reservation.status).toBe("reserved");
    expect(await getAvailableStock(backorder.variantId)).toMatchObject({
      quantityOnHand: 1,
      quantityReserved: 5,
      available: 0,
      inventoryPolicy: "allow_backorder",
    });
  });

  test("allows only one competing deny-policy reservation to consume limited stock", async () => {
    const { variantId } = await createInventoryFixture({ quantityOnHand: 3, quantityReserved: 0 });

    const results = await Promise.allSettled([
      reserveStock({ variantId, quantity: 2, idempotencyKey: "competing-1" }),
      reserveStock({ variantId, quantity: 2, idempotencyKey: "competing-2" }),
    ]);

    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
    expect(await getAvailableStock(variantId)).toMatchObject({
      quantityOnHand: 3,
      quantityReserved: 2,
      available: 1,
    });
  });

  test("releases expired reservations idempotently", async () => {
    const { variantId } = await createInventoryFixture({ quantityOnHand: 4, quantityReserved: 0 });
    const expiresAt = new Date(Date.now() - 60_000);
    const reservation = await reserveStock({
      variantId,
      quantity: 2,
      idempotencyKey: "expired-1",
      expiresAt,
    });

    const released = await releaseExpiredReservations(new Date());
    expect(released).toHaveLength(1);
    expect(released[0]!.id).toBe(reservation.id);
    expect(released[0]!.status).toBe("expired");
    expect(await getAvailableStock(variantId)).toMatchObject({ quantityReserved: 0, available: 4 });

    const releasedAgain = await releaseExpiredReservations(new Date());
    expect(releasedAgain).toHaveLength(0);

    const rows = await db
      .select()
      .from(inventoryReservations)
      .where(eq(inventoryReservations.id, reservation.id));
    expect(rows[0]!.status).toBe("expired");
  });

  test("legacy variant inventory patch stays compatible", async () => {
    const { variantId } = await createInventoryFixture();

    const response = await jsonRequest("PATCH", `/v1/admin/variants/${variantId}/inventory`, {
      quantityOnHand: 12,
      inventoryPolicy: "deny_when_out_of_stock",
      lowStockThreshold: 4,
    });
    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      data: { variantId, quantityOnHand: 12, quantityReserved: 2, available: 10 },
    });

    const [inventory] = await db
      .select()
      .from(variantInventory)
      .where(eq(variantInventory.variantId, variantId));
    expect(inventory!.quantityOnHand).toBe(12);
  });
});
