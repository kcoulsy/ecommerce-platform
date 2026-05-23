import { db } from "@ecommerce-platform/db";
import { checkoutSessions } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { createPaymentIntentForCheckout } from "../../payments/mutations/create-payment-intent";
import type { ShippingAddress, ShippingMethod } from "../../cart/types";
import { calculatePricing, normalizeAddress } from "../../promotions";
import { getCheckoutSessionById } from "../queries/get-checkout-session";
import type { CheckoutSessionView } from "../types";
import { assertCheckoutSessionMutable } from "./helpers";

export async function updateCheckoutShippingAddress(
  session: CheckoutSessionView,
  shippingAddress: ShippingAddress,
) {
  assertCheckoutSessionMutable(session);
  const normalizedAddress = normalizeAddress(shippingAddress);
  const totals = await calculatePricing({ ...session, shippingAddress: normalizedAddress });

  await db
    .update(checkoutSessions)
    .set({ ...totals, shippingAddress: normalizedAddress, status: "shipping_selected" })
    .where(eq(checkoutSessions.id, session.id));

  return getCheckoutSessionById(session.id);
}

export async function updateCheckoutShippingMethod(
  session: CheckoutSessionView,
  shippingMethod: ShippingMethod,
) {
  assertCheckoutSessionMutable(session);
  const totals = await calculatePricing({ ...session, shippingMethod });

  await db
    .update(checkoutSessions)
    .set({ ...totals, shippingMethod, status: "shipping_selected" })
    .where(eq(checkoutSessions.id, session.id));

  return getCheckoutSessionById(session.id);
}

export async function createPaymentIntentPlaceholder(
  session: CheckoutSessionView,
  input: { idempotencyKey?: string },
) {
  await createPaymentIntentForCheckout(session, input);
  return getCheckoutSessionById(session.id);
}
