import type {
  inventoryAdjustments,
  inventoryReservations,
  products,
  variantInventory,
  variants,
} from "@ecommerce-platform/db/schema";

export type InventoryRow = typeof variantInventory.$inferSelect;
export type InventoryReservationRow = typeof inventoryReservations.$inferSelect;
export type InventoryAdjustmentRow = typeof inventoryAdjustments.$inferSelect;
export type InventoryVariantRow = typeof variants.$inferSelect;
export type InventoryProductRow = typeof products.$inferSelect;

export type InventoryView = {
  inventory: InventoryRow;
  variant: InventoryVariantRow;
  product: InventoryProductRow;
};
