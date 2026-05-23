import { db } from "@ecommerce-platform/db";
import { promotionCoupons } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { createCouponSchema } from "../schemas";
import { getPromotionById } from "../queries/get-promotion";
import { ensureCouponAvailable } from "./create-promotion";
import { createPromotionId, normalizeCouponCode } from "./helpers";
import type { z } from "zod";

type CreateCouponInput = z.infer<typeof createCouponSchema>;

export async function createPromotionCoupon(promotionId: string, input: CreateCouponInput) {
  await getPromotionById(promotionId);
  const code = normalizeCouponCode(input.code);
  await ensureCouponAvailable(code);

  await db.insert(promotionCoupons).values({
    id: createPromotionId("pcpn"),
    promotionId,
    code,
    status: input.status,
    usageLimit: input.usageLimit ?? null,
  });

  return getPromotionById(promotionId);
}

export async function deletePromotionCoupon(promotionId: string, couponId: string) {
  await getPromotionById(promotionId);

  const [deleted] = await db
    .delete(promotionCoupons)
    .where(eq(promotionCoupons.id, couponId))
    .returning();

  if (!deleted || deleted.promotionId !== promotionId) {
    throw notFound("PROMOTION_COUPON_NOT_FOUND", "Promotion coupon not found");
  }

  return getPromotionById(promotionId);
}
