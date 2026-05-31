import { db } from "@ecommerce-platform/db";
import { promotionCoupons, promotions } from "@ecommerce-platform/db/schema";
import { and, eq } from "drizzle-orm";
import {
  cartHasShippableItems,
  cartRequiresShipping,
  type ProductKind,
} from "../catalog/product-metadata";
import { conflict } from "../../lib/api-error";
import { normalizeCouponCode } from "./mutations/helpers";

export type PriceableCartItem = {
  unitPrice: number;
  quantity: number;
  kind?: ProductKind;
  requiresShipping?: boolean;
};

export type PriceableCart = {
  currency: string;
  couponCode: string | null;
  shippingAddress?: { country?: string; postalCode?: string; region?: string } | null;
  shippingMethod?: { id?: string; name?: string } | null;
  items: PriceableCartItem[];
};

export type PricingResult = {
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  taxTotal: number;
  total: number;
};

export async function calculatePricing(cart: PriceableCart): Promise<PricingResult> {
  const subtotal = cart.items.reduce((total, item) => total + item.unitPrice * item.quantity, 0);
  const discountTotal = await calculateDiscountTotal(cart, subtotal);
  const discountedSubtotal = subtotal - discountTotal;
  const shippingTotal = calculateShippingTotal(cart, discountedSubtotal);
  const taxTotal = calculateTaxTotal(cart, discountedSubtotal, shippingTotal);
  const total = Math.max(discountedSubtotal + shippingTotal + taxTotal, 0);

  return { subtotal, discountTotal, shippingTotal, taxTotal, total };
}

export function normalizeAddress<T extends { country?: string; postalCode?: string }>(address: T): T {
  if (address.country && address.country.trim().length !== 2) {
    throw conflict("ADDRESS_VALIDATION_CONFLICT", "Address country must be a two-letter code");
  }

  return {
    ...address,
    country: address.country?.trim().toUpperCase(),
    postalCode: address.postalCode?.trim().toUpperCase(),
  };
}

async function calculateDiscountTotal(cart: PriceableCart, subtotal: number) {
  if (!cart.couponCode) {
    return 0;
  }

  const code = normalizeCouponCode(cart.couponCode);
  const [row] = await db
    .select({ promotion: promotions, coupon: promotionCoupons })
    .from(promotionCoupons)
    .innerJoin(promotions, eq(promotions.id, promotionCoupons.promotionId))
    .where(and(eq(promotionCoupons.code, code), eq(promotionCoupons.status, "active")))
    .limit(1);

  if (!row || row.promotion.status !== "active") {
    throw conflict("COUPON_INVALID_CONFLICT", "Coupon is not active");
  }

  const now = new Date();

  if (row.promotion.startsAt && row.promotion.startsAt > now) {
    throw conflict("COUPON_INVALID_CONFLICT", "Coupon is not active yet");
  }

  if (row.promotion.endsAt && row.promotion.endsAt <= now) {
    throw conflict("COUPON_EXPIRED_CONFLICT", "Coupon has expired");
  }

  if (row.promotion.currency && row.promotion.currency !== cart.currency) {
    throw conflict("COUPON_CURRENCY_CONFLICT", "Coupon does not apply to this currency");
  }

  if (row.promotion.minimumSubtotal > subtotal) {
    throw conflict("COUPON_MINIMUM_SUBTOTAL_CONFLICT", "Cart subtotal is below coupon minimum");
  }

  if (row.promotion.usageLimit !== null && row.promotion.usageCount >= row.promotion.usageLimit) {
    throw conflict("COUPON_USAGE_LIMIT_CONFLICT", "Coupon usage limit reached");
  }

  if (row.coupon.usageLimit !== null && row.coupon.usageCount >= row.coupon.usageLimit) {
    throw conflict("COUPON_USAGE_LIMIT_CONFLICT", "Coupon usage limit reached");
  }

  if (row.promotion.discountType === "percentage") {
    return Math.min(subtotal, Math.floor((subtotal * row.promotion.discountValue) / 100));
  }

  return Math.min(subtotal, row.promotion.discountValue);
}

function calculateShippingTotal(cart: PriceableCart, discountedSubtotal: number) {
  const metadata = cart.items.map((item) => ({
    requiresShipping: item.requiresShipping ?? true,
    kind: item.kind ?? "physical",
  }));

  if (!cartRequiresShipping(metadata)) {
    return 0;
  }

  if (!cart.shippingMethod?.id) {
    return 0;
  }

  if (cart.shippingMethod.id === "digital") {
    return 0;
  }

  if (cart.shippingMethod.id === "free" || discountedSubtotal >= 10_000) {
    return 0;
  }

  if (cart.shippingMethod.id === "express") {
    return 1500;
  }

  return 500;
}

function calculateTaxTotal(cart: PriceableCart, discountedSubtotal: number, shippingTotal: number) {
  if (cart.shippingAddress?.country !== "GB") {
    return 0;
  }

  const metadata = cart.items.map((item) => ({
    requiresShipping: item.requiresShipping ?? true,
    kind: item.kind ?? "physical",
  }));

  if (cartHasShippableItems(metadata)) {
    return Math.floor((discountedSubtotal + shippingTotal) * 0.2);
  }

  return Math.floor(discountedSubtotal * 0.2);
}
