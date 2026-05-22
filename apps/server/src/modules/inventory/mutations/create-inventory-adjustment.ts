import { db } from "@ecommerce-platform/db";
import { inventoryAdjustments, variantInventory } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { conflict } from "../../../lib/api-error";
import type { createInventoryAdjustmentSchema } from "../schemas";
import {
  assertInventoryExists,
  assertVariantExists,
  createId,
  enqueueVariantInventoryReindex,
} from "./helpers";
import type { z } from "zod";

type CreateInventoryAdjustmentInput = z.infer<typeof createInventoryAdjustmentSchema>;

export async function createInventoryAdjustment(
  variantId: string,
  input: CreateInventoryAdjustmentInput,
  options: { actorId?: string | null } = {},
) {
  const variant = await assertVariantExists(variantId);
  const current = await assertInventoryExists(variantId);
  const nextQuantity = current.quantityOnHand + input.delta;

  if (nextQuantity < 0) {
    throw conflict(
      "INVENTORY_ADJUSTMENT_CONFLICT",
      "Inventory adjustment cannot make stock negative",
    );
  }

  const result = await db.transaction(async (tx) => {
    const [inventory] = await tx
      .update(variantInventory)
      .set({ quantityOnHand: nextQuantity })
      .where(eq(variantInventory.variantId, variantId))
      .returning();

    const [adjustment] = await tx
      .insert(inventoryAdjustments)
      .values({
        id: createId("iadj"),
        variantId,
        delta: input.delta,
        reason: input.reason,
        note: input.note,
        actorId: options.actorId ?? null,
        quantityOnHandBefore: current.quantityOnHand,
        quantityOnHandAfter: nextQuantity,
      })
      .returning();

    return { inventory: inventory!, adjustment: adjustment! };
  });

  await enqueueVariantInventoryReindex({
    productId: variant.productId,
    variantId,
  });

  return result;
}
