import { db } from "@ecommerce-platform/db";
import { inventoryReservations, variantInventory, variants } from "@ecommerce-platform/db/schema";
import { and, eq, lte, sql } from "drizzle-orm";
import { conflict, notFound } from "../../../lib/api-error";
import { createId, enqueueVariantInventoryReindex } from "./helpers";

const DEFAULT_RESERVATION_MINUTES = 15;

type ReserveStockInput = {
  variantId: string;
  quantity: number;
  checkoutSessionId?: string | null;
  idempotencyKey?: string | null;
  expiresAt?: Date | null;
};

export async function reserveStock(input: ReserveStockInput) {
  if (input.quantity <= 0) {
    throw conflict("INVENTORY_RESERVATION_CONFLICT", "Reservation quantity must be positive");
  }

  const reservation = await db.transaction(async (tx) => {
    if (input.idempotencyKey) {
      const [existing] = await tx
        .select()
        .from(inventoryReservations)
        .where(eq(inventoryReservations.idempotencyKey, input.idempotencyKey))
        .limit(1);

      if (existing) {
        return existing;
      }
    }

    const [row] = await tx
      .select({
        inventory: variantInventory,
        variant: variants,
      })
      .from(variantInventory)
      .innerJoin(variants, eq(variants.id, variantInventory.variantId))
      .where(eq(variantInventory.variantId, input.variantId))
      .limit(1);

    if (!row) {
      const [variant] = await tx
        .select({ id: variants.id })
        .from(variants)
        .where(eq(variants.id, input.variantId))
        .limit(1);

      if (!variant) {
        throw notFound("VARIANT_NOT_FOUND", "Variant not found");
      }

      throw notFound("VARIANT_INVENTORY_NOT_FOUND", "Variant inventory not found");
    }

    const [created] = await tx
      .insert(inventoryReservations)
      .values({
        id: createId("ires"),
        variantId: input.variantId,
        quantity: input.quantity,
        checkoutSessionId: input.checkoutSessionId ?? null,
        idempotencyKey: input.idempotencyKey ?? null,
        expiresAt:
          input.expiresAt ?? new Date(Date.now() + DEFAULT_RESERVATION_MINUTES * 60 * 1000),
      })
      .returning();

    const stockConditions = [eq(variantInventory.variantId, input.variantId)];

    if (row.inventory.inventoryPolicy === "deny_when_out_of_stock") {
      stockConditions.push(
        sql`${variantInventory.quantityOnHand} - ${variantInventory.quantityReserved} >= ${input.quantity}`,
      );
    }

    const [updatedInventory] = await tx
      .update(variantInventory)
      .set({
        quantityReserved: sql`${variantInventory.quantityReserved} + ${input.quantity}`,
      })
      .where(and(...stockConditions))
      .returning({ variantId: variantInventory.variantId });

    if (!updatedInventory) {
      throw conflict("INSUFFICIENT_INVENTORY_CONFLICT", "Insufficient inventory available");
    }

    return created!;
  });

  const [variant] = await db
    .select({ productId: variants.productId })
    .from(variants)
    .where(eq(variants.id, reservation.variantId))
    .limit(1);

  if (variant && reservation.status === "reserved") {
    await enqueueVariantInventoryReindex({
      productId: variant.productId,
      variantId: reservation.variantId,
    });
  }

  return reservation;
}

export async function releaseReservation(reservationId: string) {
  return transitionReservation(reservationId, "released");
}

export async function commitReservation(reservationId: string) {
  return transitionReservation(reservationId, "committed");
}

export async function releaseExpiredReservations(now = new Date()) {
  const expired = await db
    .select({ id: inventoryReservations.id })
    .from(inventoryReservations)
    .where(
      and(eq(inventoryReservations.status, "reserved"), lte(inventoryReservations.expiresAt, now)),
    );

  const released = [];

  for (const reservation of expired) {
    released.push(await transitionReservation(reservation.id, "expired"));
  }

  return released;
}

async function transitionReservation(
  reservationId: string,
  nextStatus: "released" | "committed" | "expired",
) {
  const result = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(inventoryReservations)
      .set({ status: nextStatus })
      .where(
        and(
          eq(inventoryReservations.id, reservationId),
          eq(inventoryReservations.status, "reserved"),
        ),
      )
      .returning();

    if (!updated) {
      const [reservation] = await tx
        .select()
        .from(inventoryReservations)
        .where(eq(inventoryReservations.id, reservationId))
        .limit(1);

      if (!reservation) {
        throw notFound("INVENTORY_RESERVATION_NOT_FOUND", "Inventory reservation not found");
      }

      return { reservation, changed: false };
    }

    const inventoryUpdate = {
      quantityReserved: sql`max(${variantInventory.quantityReserved} - ${updated.quantity}, 0)`,
      ...(nextStatus === "committed"
        ? {
            quantityOnHand: sql`${variantInventory.quantityOnHand} - ${updated.quantity}`,
          }
        : {}),
    };

    const [inventory] = await tx
      .update(variantInventory)
      .set(inventoryUpdate)
      .where(eq(variantInventory.variantId, updated.variantId))
      .returning({ variantId: variantInventory.variantId });

    if (!inventory) {
      throw notFound("VARIANT_INVENTORY_NOT_FOUND", "Variant inventory not found");
    }

    return { reservation: updated!, changed: true };
  });

  if (result.changed) {
    const [variant] = await db
      .select({ productId: variants.productId })
      .from(variants)
      .where(eq(variants.id, result.reservation.variantId))
      .limit(1);

    if (variant) {
      await enqueueVariantInventoryReindex({
        productId: variant.productId,
        variantId: result.reservation.variantId,
      });
    }
  }

  return result.reservation;
}
