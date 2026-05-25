import type { CheckoutSessionView } from "../types";
import { conflict, forbidden } from "../../../lib/api-error";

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
    if (identity.userId !== session.userId && identity.cartId !== session.cartId) {
      throw forbidden("Checkout session access denied");
    }

    return;
  }

  if (identity.cartId !== session.cartId) {
    throw forbidden("Checkout session access denied");
  }
}

export function assertCheckoutSessionMutable(session: CheckoutSessionView) {
  assertCheckoutSessionNotExpired(session);

  if (!["created", "shipping_selected"].includes(session.status)) {
    throw conflict("CHECKOUT_SESSION_STATUS_CONFLICT", "Checkout session can no longer be updated");
  }
}

export function assertCheckoutSessionCanCreatePaymentIntent(session: CheckoutSessionView) {
  assertCheckoutSessionNotExpired(session);

  if (!["created", "shipping_selected", "payment_required"].includes(session.status)) {
    throw conflict("CHECKOUT_SESSION_STATUS_CONFLICT", "Checkout session is not ready for payment");
  }

  if (session.items.length === 0) {
    throw conflict("EMPTY_CHECKOUT_SESSION_CONFLICT", "Checkout session must contain items");
  }
}

export function assertCheckoutSessionCanBecomeOrder(session: CheckoutSessionView) {
  assertCheckoutSessionNotExpired(session);

  if (!["payment_required", "payment_processing"].includes(session.status)) {
    throw conflict(
      "CHECKOUT_SESSION_STATUS_CONFLICT",
      "Checkout session is not ready to be completed",
    );
  }

  if (session.items.length === 0) {
    throw conflict("EMPTY_CHECKOUT_SESSION_CONFLICT", "Checkout session must contain items");
  }
}

function assertCheckoutSessionNotExpired(session: CheckoutSessionView) {
  if (session.expiresAt <= new Date()) {
    throw conflict("CHECKOUT_SESSION_EXPIRED_CONFLICT", "Checkout session has expired");
  }
}
