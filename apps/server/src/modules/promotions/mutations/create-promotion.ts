import { db } from "@ecommerce-platform/db";
import { promotionCoupons, promotions } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { conflict } from "../../../lib/api-error";
import type { createPromotionSchema } from "../schemas";
import { getPromotionById } from "../queries/get-promotion";
import { createPromotionId, normalizeCouponCode } from "./helpers";
import type { z } from "zod";

type CreatePromotionInput = z.infer<typeof createPromotionSchema>;

export async function createPromotion(input: CreatePromotionInput) {
  const promotionId = createPromotionId("promo");
  const code = input.code ? normalizeCouponCode(input.code) : null;

  if (code) {
    await ensureCouponAvailable(code);
  }

  await db.transaction(async (tx) => {
    await tx.insert(promotions).values({
      id: promotionId,
      name: input.name,
      status: input.status,
      discountType: input.discountType,
      discountValue: input.discountValue,
      currency: input.currency?.toUpperCase() ?? null,
      minimumSubtotal: input.minimumSubtotal,
      startsAt: input.startsAt ? new Date(input.startsAt) : null,
      endsAt: input.endsAt ? new Date(input.endsAt) : null,
      usageLimit: input.usageLimit ?? null,
    });

    if (code) {
      await tx.insert(promotionCoupons).values({
        id: createPromotionId("pcpn"),
        promotionId,
        code,
      });
    }
  });

  return getPromotionById(promotionId);
}

export async function ensureCouponAvailable(code: string) {
  const [existing] = await db
    .select({ id: promotionCoupons.id })
    .from(promotionCoupons)
    .where(eq(promotionCoupons.code, normalizeCouponCode(code)))
    .limit(1);

  if (existing) {
    throw conflict("COUPON_CODE_CONFLICT", "Coupon code already exists");
  }
}
