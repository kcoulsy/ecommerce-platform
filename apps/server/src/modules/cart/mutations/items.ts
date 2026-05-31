import { db } from "@ecommerce-platform/db";
import { cartItems } from "@ecommerce-platform/db/schema";
import { and, eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import { getCartById } from "../queries/get-cart";
import type { CartView } from "../types";
import {
  assertCartCurrency,
  assertVariantQuantityAvailable,
  createId,
  recalculateCart,
  snapshotForVariant,
} from "./helpers";

export async function addCartItem(
  cart: CartView,
  input: { variantId: string; quantity: number },
) {
  const [existing] = await db
    .select()
    .from(cartItems)
    .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.variantId, input.variantId)))
    .limit(1);

  const nextQuantity = (existing?.quantity ?? 0) + input.quantity;
  const purchasable = await assertVariantQuantityAvailable(input.variantId, nextQuantity);
  await assertCartCurrency(cart, purchasable.variant.currency);

  if (existing) {
    await db
      .update(cartItems)
      .set({ quantity: nextQuantity })
      .where(eq(cartItems.id, existing.id));
  } else {
    const snapshot = await snapshotForVariant(input.variantId, {
      countryCode: cart.shippingAddress?.country,
      quantity: input.quantity,
    });

    await db.insert(cartItems).values({
      id: createId("citem"),
      cartId: cart.id,
      variantId: input.variantId,
      quantity: input.quantity,
      unitPrice: snapshot.variant.price,
      currency: snapshot.variant.currency,
      productName: snapshot.product.name,
      productSlug: snapshot.product.slug,
      variantSku: snapshot.variant.sku,
      variantTitle: snapshot.variantTitle,
      imageUrl: snapshot.imageUrl,
    });
  }

  await recalculateCart(cart.id);
  return getCartById(cart.id);
}

export async function updateCartItem(
  cart: CartView,
  itemId: string,
  input: { quantity: number },
) {
  const item = await assertCartItem(cart.id, itemId);

  if (input.quantity === 0) {
    await db.delete(cartItems).where(eq(cartItems.id, item.id));
    await recalculateCart(cart.id);
    return getCartById(cart.id);
  }

  await assertVariantQuantityAvailable(item.variantId, input.quantity);
  await db.update(cartItems).set({ quantity: input.quantity }).where(eq(cartItems.id, item.id));
  await recalculateCart(cart.id);

  return getCartById(cart.id);
}

export async function removeCartItem(cart: CartView, itemId: string) {
  const item = await assertCartItem(cart.id, itemId);

  await db.delete(cartItems).where(eq(cartItems.id, item.id));
  await recalculateCart(cart.id);

  return getCartById(cart.id);
}

async function assertCartItem(cartId: string, itemId: string) {
  const [item] = await db
    .select()
    .from(cartItems)
    .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cartId)))
    .limit(1);

  if (!item) {
    throw notFound("CART_ITEM_NOT_FOUND", "Cart item not found");
  }

  return item;
}
