import { db } from "@ecommerce-platform/db";
import { products, variantInventory, variants } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { InventoryView } from "../types";

export async function getInventoryByVariantId(variantId: string): Promise<InventoryView> {
  const [row] = await db
    .select({
      inventory: variantInventory,
      variant: variants,
      product: products,
    })
    .from(variantInventory)
    .innerJoin(variants, eq(variants.id, variantInventory.variantId))
    .innerJoin(products, eq(products.id, variants.productId))
    .where(eq(variantInventory.variantId, variantId))
    .limit(1);

  if (!row) {
    const [variant] = await db
      .select({ id: variants.id })
      .from(variants)
      .where(eq(variants.id, variantId))
      .limit(1);

    if (!variant) {
      throw notFound("VARIANT_NOT_FOUND", "Variant not found");
    }

    throw notFound("VARIANT_INVENTORY_NOT_FOUND", "Variant inventory not found");
  }

  return row;
}

export async function getAvailableStock(variantId: string) {
  const view = await getInventoryByVariantId(variantId);

  return {
    variantId,
    quantityOnHand: view.inventory.quantityOnHand,
    quantityReserved: view.inventory.quantityReserved,
    available: Math.max(view.inventory.quantityOnHand - view.inventory.quantityReserved, 0),
    inventoryPolicy: view.inventory.inventoryPolicy,
  };
}
