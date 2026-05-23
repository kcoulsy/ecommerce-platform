import type { PromotionCouponRow, PromotionWithCoupons } from "../types";

export function mapPromotion(promotion: PromotionWithCoupons) {
  return {
    id: promotion.id,
    name: promotion.name,
    status: promotion.status,
    discountType: promotion.discountType,
    discountValue: promotion.discountValue,
    currency: promotion.currency,
    minimumSubtotal: promotion.minimumSubtotal,
    startsAt: promotion.startsAt?.toISOString() ?? null,
    endsAt: promotion.endsAt?.toISOString() ?? null,
    usageLimit: promotion.usageLimit,
    usageCount: promotion.usageCount,
    coupons: promotion.coupons.map(mapPromotionCoupon),
    createdAt: promotion.createdAt.toISOString(),
    updatedAt: promotion.updatedAt.toISOString(),
  };
}

function mapPromotionCoupon(coupon: PromotionCouponRow) {
  return {
    id: coupon.id,
    promotionId: coupon.promotionId,
    code: coupon.code,
    status: coupon.status,
    usageLimit: coupon.usageLimit,
    usageCount: coupon.usageCount,
    createdAt: coupon.createdAt.toISOString(),
    updatedAt: coupon.updatedAt.toISOString(),
  };
}
