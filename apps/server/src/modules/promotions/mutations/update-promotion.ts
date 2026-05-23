import { db } from "@ecommerce-platform/db";
import { promotions } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import type { updatePromotionSchema } from "../schemas";
import { getPromotionById } from "../queries/get-promotion";
import type { z } from "zod";

type UpdatePromotionInput = z.infer<typeof updatePromotionSchema>;

export async function updatePromotion(promotionId: string, input: UpdatePromotionInput) {
  await getPromotionById(promotionId);

  await db
    .update(promotions)
    .set({
      ...(input.name ? { name: input.name } : {}),
      ...(input.status ? { status: input.status } : {}),
      ...(input.discountType ? { discountType: input.discountType } : {}),
      ...(input.discountValue !== undefined ? { discountValue: input.discountValue } : {}),
      ...(input.currency !== undefined ? { currency: input.currency?.toUpperCase() ?? null } : {}),
      ...(input.minimumSubtotal !== undefined ? { minimumSubtotal: input.minimumSubtotal } : {}),
      ...(input.startsAt !== undefined
        ? { startsAt: input.startsAt ? new Date(input.startsAt) : null }
        : {}),
      ...(input.endsAt !== undefined ? { endsAt: input.endsAt ? new Date(input.endsAt) : null } : {}),
      ...(input.usageLimit !== undefined ? { usageLimit: input.usageLimit ?? null } : {}),
    })
    .where(eq(promotions.id, promotionId));

  return getPromotionById(promotionId);
}
