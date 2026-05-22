import { db } from "@ecommerce-platform/db";
import { variantInventory } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import type { updateInventorySchema } from "../schemas";
import {
  assertInventoryExists,
  assertVariantExists,
  enqueueVariantInventoryReindex,
} from "./helpers";
import type { z } from "zod";

type UpdateInventoryInput = z.infer<typeof updateInventorySchema>;

export async function updateInventory(variantId: string, input: UpdateInventoryInput) {
  const variant = await assertVariantExists(variantId);
  await assertInventoryExists(variantId);

  const [inventory] = await db
    .update(variantInventory)
    .set(input)
    .where(eq(variantInventory.variantId, variantId))
    .returning();

  await enqueueVariantInventoryReindex({
    productId: variant.productId,
    variantId,
  });

  return inventory!;
}
