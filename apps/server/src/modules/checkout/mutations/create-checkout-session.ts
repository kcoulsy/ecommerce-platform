import { db } from "@ecommerce-platform/db";
import { carts, checkoutSessionItems, checkoutSessions } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { conflict } from "../../../lib/api-error";
import { refreshCartPricing } from "../../cart/mutations/pricing";
import type { CartView } from "../../cart/types";
import { releaseReservation, reserveStock } from "../../inventory";
import { getCheckoutSessionById } from "../queries/get-checkout-session";
import { checkoutExpiresAt, createCheckoutId } from "./helpers";

export async function createCheckoutSession(cart: CartView) {
  if (cart.status !== "active") {
    throw conflict("CART_NOT_ACTIVE_CONFLICT", "Cart is not active");
  }

  if (cart.items.length === 0) {
    throw conflict("EMPTY_CART_CONFLICT", "Cart must contain at least one item");
  }

  const pricedCart = await refreshCartPricing(cart);

  const checkoutSessionId = createCheckoutId("chk");
  const reservations: Awaited<ReturnType<typeof reserveStock>>[] = [];

  try {
    for (const item of pricedCart.items) {
      reservations.push(
        await reserveStock({
          variantId: item.variantId,
          quantity: item.quantity,
          checkoutSessionId,
          idempotencyKey: `checkout:${checkoutSessionId}:reserve:${item.id}`,
        }),
      );
    }

    await db.transaction(async (tx) => {
      await tx.insert(checkoutSessions).values({
        id: checkoutSessionId,
        cartId: pricedCart.id,
        userId: pricedCart.userId,
        status: "created",
        currency: pricedCart.currency,
        couponCode: pricedCart.couponCode,
        shippingAddress: pricedCart.shippingAddress,
        shippingMethod: pricedCart.shippingMethod,
        subtotal: pricedCart.subtotal,
        discountTotal: pricedCart.discountTotal,
        shippingTotal: pricedCart.shippingTotal,
        taxTotal: pricedCart.taxTotal,
        total: pricedCart.total,
        expiresAt: checkoutExpiresAt(),
      });

      await tx.insert(checkoutSessionItems).values(
        pricedCart.items.map((item, index) => ({
          id: createCheckoutId("chki"),
          checkoutSessionId,
          cartItemId: item.id,
          variantId: item.variantId,
          reservationId: reservations[index]!.id,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          currency: item.currency,
          productName: item.productName,
          productSlug: item.productSlug,
          variantSku: item.variantSku,
          variantTitle: item.variantTitle,
          imageUrl: item.imageUrl,
        })),
      );

      await tx.update(carts).set({ status: "checkout_started" }).where(eq(carts.id, pricedCart.id));
    });
  } catch (error) {
    await Promise.allSettled(reservations.map((reservation) => releaseReservation(reservation.id)));
    throw error;
  }

  return getCheckoutSessionById(checkoutSessionId);
}
