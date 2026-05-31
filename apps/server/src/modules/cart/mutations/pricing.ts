import { db } from "@ecommerce-platform/db";
import { cartItems, carts } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { conflict } from "../../../lib/api-error";
import { getCartById } from "../queries/get-cart";
import type { CartView } from "../types";
import { assertVariantQuantityAvailable, recalculateCart, snapshotForVariant } from "./helpers";

export async function refreshCartPricing(cart: CartView) {
  if (cart.items.length === 0) {
    return cart;
  }

  let currency = cart.items[0]?.currency ?? cart.currency;

  for (const item of cart.items) {
    const purchasable = await assertVariantQuantityAvailable(item.variantId, item.quantity, {
      countryCode: cart.shippingAddress?.country,
    });

    if (purchasable.variant.currency !== currency) {
      throw conflict("CART_CURRENCY_CONFLICT", "Cart items must use the same currency");
    }

    currency = purchasable.variant.currency;
    const snapshot = await snapshotForVariant(item.variantId, {
      countryCode: cart.shippingAddress?.country,
      quantity: item.quantity,
    });

    if (
      item.unitPrice !== snapshot.variant.price ||
      item.currency !== snapshot.variant.currency ||
      item.productName !== snapshot.product.name ||
      item.productSlug !== snapshot.product.slug ||
      item.variantSku !== snapshot.variant.sku ||
      item.variantTitle !== snapshot.variantTitle ||
      item.imageUrl !== snapshot.imageUrl
    ) {
      await db
        .update(cartItems)
        .set({
          unitPrice: snapshot.variant.price,
          currency: snapshot.variant.currency,
          productName: snapshot.product.name,
          productSlug: snapshot.product.slug,
          variantSku: snapshot.variant.sku,
          variantTitle: snapshot.variantTitle,
          imageUrl: snapshot.imageUrl,
        })
        .where(eq(cartItems.id, item.id));
    }
  }

  if (cart.currency !== currency) {
    await db.update(carts).set({ currency }).where(eq(carts.id, cart.id));
  }

  await recalculateCart(cart.id);

  return getCartById(cart.id);
}
