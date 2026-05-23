import type { promotionCoupons, promotions } from "@ecommerce-platform/db/schema";

export type PromotionRow = typeof promotions.$inferSelect;
export type PromotionCouponRow = typeof promotionCoupons.$inferSelect;

export type PromotionWithCoupons = PromotionRow & {
  coupons: PromotionCouponRow[];
};
