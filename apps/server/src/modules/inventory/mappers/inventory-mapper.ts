import type {
  InventoryAdjustmentRow,
  InventoryReservationRow,
  InventoryRow,
  InventoryView,
} from "../types";

export function availableFor(inventory: Pick<InventoryRow, "quantityOnHand" | "quantityReserved">) {
  return Math.max(inventory.quantityOnHand - inventory.quantityReserved, 0);
}

export function mapInventory(inventory: InventoryRow | null) {
  if (!inventory) {
    return null;
  }

  return {
    variantId: inventory.variantId,
    quantityOnHand: inventory.quantityOnHand,
    quantityReserved: inventory.quantityReserved,
    available: availableFor(inventory),
    inventoryPolicy: inventory.inventoryPolicy,
    lowStockThreshold: inventory.lowStockThreshold,
    updatedAt: inventory.updatedAt.toISOString(),
  };
}

export function mapInventoryView(view: InventoryView) {
  const inventory = mapInventory(view.inventory)!;

  return {
    ...inventory,
    variant: {
      id: view.variant.id,
      sku: view.variant.sku,
      active: view.variant.active,
    },
    product: {
      id: view.product.id,
      name: view.product.name,
      slug: view.product.slug,
      status: view.product.status,
    },
  };
}

export function mapInventoryReservation(reservation: InventoryReservationRow) {
  return {
    id: reservation.id,
    variantId: reservation.variantId,
    quantity: reservation.quantity,
    status: reservation.status,
    checkoutSessionId: reservation.checkoutSessionId,
    orderId: reservation.orderId,
    idempotencyKey: reservation.idempotencyKey,
    expiresAt: reservation.expiresAt.toISOString(),
    createdAt: reservation.createdAt.toISOString(),
    updatedAt: reservation.updatedAt.toISOString(),
  };
}

export function mapInventoryAdjustment(adjustment: InventoryAdjustmentRow) {
  return {
    id: adjustment.id,
    variantId: adjustment.variantId,
    delta: adjustment.delta,
    reason: adjustment.reason,
    note: adjustment.note,
    actorId: adjustment.actorId,
    quantityOnHandBefore: adjustment.quantityOnHandBefore,
    quantityOnHandAfter: adjustment.quantityOnHandAfter,
    createdAt: adjustment.createdAt.toISOString(),
  };
}
