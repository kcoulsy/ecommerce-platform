import { db } from "@ecommerce-platform/db";
import { checkoutSessions } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import type { ShippingAddress, ShippingMethod } from "../../cart/types";
import { getCheckoutSessionById } from "../queries/get-checkout-session";
import type { CheckoutSessionView } from "../types";
import {
  assertCheckoutSessionCanCreatePaymentIntent,
  assertCheckoutSessionMutable,
} from "./helpers";

export async function updateCheckoutShippingAddress(
  session: CheckoutSessionView,
  shippingAddress: ShippingAddress,
) {
  assertCheckoutSessionMutable(session);

  await db
    .update(checkoutSessions)
    .set({ shippingAddress, status: "shipping_selected" })
    .where(eq(checkoutSessions.id, session.id));

  return getCheckoutSessionById(session.id);
}

export async function updateCheckoutShippingMethod(
  session: CheckoutSessionView,
  shippingMethod: ShippingMethod,
) {
  assertCheckoutSessionMutable(session);

  await db
    .update(checkoutSessions)
    .set({ shippingMethod, status: "shipping_selected" })
    .where(eq(checkoutSessions.id, session.id));

  return getCheckoutSessionById(session.id);
}

export async function createPaymentIntentPlaceholder(
  session: CheckoutSessionView,
  input: { idempotencyKey?: string },
) {
  assertCheckoutSessionCanCreatePaymentIntent(session);

  if (session.paymentIntentId) {
    return getCheckoutSessionById(session.id);
  }

  const paymentIdempotencyKey = input.idempotencyKey ?? `checkout:${session.id}:payment-intent`;
  const paymentIntentId = `pi_stub_${crypto.randomUUID().replaceAll("-", "")}`;

  await db
    .update(checkoutSessions)
    .set({
      status: "payment_required",
      paymentProvider: "stripe",
      paymentIntentId,
      paymentIdempotencyKey,
    })
    .where(eq(checkoutSessions.id, session.id));

  return getCheckoutSessionById(session.id);
}
