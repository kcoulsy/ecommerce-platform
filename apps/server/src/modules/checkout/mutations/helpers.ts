import type { CheckoutSessionView } from "../types";
import { forbidden } from "../../../lib/api-error";

export const CHECKOUT_SESSION_TTL_MINUTES = 30;

export function createCheckoutId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}

export function checkoutExpiresAt() {
  return new Date(Date.now() + CHECKOUT_SESSION_TTL_MINUTES * 60 * 1000);
}

export function assertCheckoutSessionOwner(
  session: CheckoutSessionView,
  identity: { cartId?: string | null; userId?: string | null },
) {
  if (session.userId) {
    if (identity.userId !== session.userId) {
      throw forbidden("Checkout session access denied");
    }

    return;
  }

  if (identity.cartId !== session.cartId) {
    throw forbidden("Checkout session access denied");
  }
}
