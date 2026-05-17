import type { VariantInventoryRow } from "../types";

export function mapInventory(inventory: VariantInventoryRow | null) {
  if (!inventory) {
    return null;
  }

  return {
    quantityOnHand: inventory.quantityOnHand,
    quantityReserved: inventory.quantityReserved,
    available:
      inventory.quantityOnHand - inventory.quantityReserved > 0
        ? inventory.quantityOnHand - inventory.quantityReserved
        : 0,
    inventoryPolicy: inventory.inventoryPolicy,
    lowStockThreshold: inventory.lowStockThreshold,
    updatedAt: inventory.updatedAt.toISOString(),
  };
}
