import { db } from "@ecommerce-platform/db";
import { carts } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { getCartById } from "../queries/get-cart";
import type { CartView, ShippingAddress, ShippingMethod } from "../types";
import { recalculateCart } from "./helpers";

export async function updateCartCoupon(cart: CartView, couponCode: string | null) {
  await db
    .update(carts)
    .set({
      couponCode,
      discountTotal: 0,
    })
    .where(eq(carts.id, cart.id));

  await recalculateCart(cart.id);
  return getCartById(cart.id);
}

export async function updateCartShippingAddress(cart: CartView, shippingAddress: ShippingAddress) {
  await db
    .update(carts)
    .set({
      shippingAddress,
      taxTotal: 0,
    })
    .where(eq(carts.id, cart.id));

  await recalculateCart(cart.id);
  return getCartById(cart.id);
}

export async function updateCartShippingMethod(cart: CartView, shippingMethod: ShippingMethod) {
  await db
    .update(carts)
    .set({
      shippingMethod,
      shippingTotal: 0,
    })
    .where(eq(carts.id, cart.id));

  await recalculateCart(cart.id);
  return getCartById(cart.id);
}
