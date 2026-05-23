import { db } from "@ecommerce-platform/db";
import { promotionCoupons, promotions } from "@ecommerce-platform/db/schema";
import { asc, eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { PromotionWithCoupons } from "../types";

export async function getPromotionById(promotionId: string): Promise<PromotionWithCoupons> {
  const [promotion] = await db
    .select()
    .from(promotions)
    .where(eq(promotions.id, promotionId))
    .limit(1);

  if (!promotion) {
    throw notFound("PROMOTION_NOT_FOUND", "Promotion not found");
  }

  const coupons = await db
    .select()
    .from(promotionCoupons)
    .where(eq(promotionCoupons.promotionId, promotion.id))
    .orderBy(asc(promotionCoupons.createdAt), asc(promotionCoupons.id));

  return { ...promotion, coupons };
}
