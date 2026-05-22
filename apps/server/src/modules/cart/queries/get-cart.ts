import { db } from "@ecommerce-platform/db";
import { cartItems, carts } from "@ecommerce-platform/db/schema";
import { and, asc, eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { CartView } from "../types";

export async function getCartById(cartId: string): Promise<CartView> {
  const cart = await maybeGetCartById(cartId);

  if (!cart) {
    throw notFound("CART_NOT_FOUND", "Cart not found");
  }

  return cart;
}

export async function maybeGetCartById(cartId: string): Promise<CartView | null> {
  const [cart] = await db.select().from(carts).where(eq(carts.id, cartId)).limit(1);

  if (!cart) {
    return null;
  }

  const items = await db
    .select()
    .from(cartItems)
    .where(eq(cartItems.cartId, cart.id))
    .orderBy(asc(cartItems.createdAt), asc(cartItems.id));

  return { ...cart, items };
}

export async function getActiveCartByUserId(userId: string): Promise<CartView | null> {
  const [cart] = await db
    .select()
    .from(carts)
    .where(and(eq(carts.userId, userId), eq(carts.status, "active")))
    .orderBy(asc(carts.createdAt), asc(carts.id))
    .limit(1);

  if (!cart) {
    return null;
  }

  return getCartById(cart.id);
}
