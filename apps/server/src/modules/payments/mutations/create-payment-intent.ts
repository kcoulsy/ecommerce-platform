import { db } from "@ecommerce-platform/db";
import { checkoutSessions, paymentAttempts } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { conflict } from "../../../lib/api-error";
import { assertCheckoutSessionCanCreatePaymentIntent } from "../../checkout/mutations/helpers";
import type { CheckoutSessionView } from "../../checkout/types";
import { createStripePaymentIntent } from "../stripe";
import { createPaymentId } from "./helpers";

export async function createPaymentIntentForCheckout(
  session: CheckoutSessionView,
  input: { idempotencyKey?: string } = {},
) {
  assertCheckoutSessionCanCreatePaymentIntent(session);

  if (session.total <= 0) {
    throw conflict("PAYMENT_AMOUNT_CONFLICT", "Checkout total must be greater than zero");
  }

  const idempotencyKey = input.idempotencyKey ?? `checkout:${session.id}:payment-intent`;
  const [existingForKey] = await db
    .select()
    .from(paymentAttempts)
    .where(eq(paymentAttempts.idempotencyKey, idempotencyKey))
    .limit(1);

  if (existingForKey) {
    return existingForKey;
  }

  const providerIntent = await createStripePaymentIntent({
    amount: session.total,
    currency: session.currency,
    idempotencyKey,
    metadata: {
      checkoutSessionId: session.id,
      cartId: session.cartId,
    },
  });

  const attemptId = createPaymentId("pay");

  await db.transaction(async (tx) => {
    await tx.insert(paymentAttempts).values({
      id: attemptId,
      checkoutSessionId: session.id,
      provider: providerIntent.provider,
      providerPaymentIntentId: providerIntent.id,
      providerClientSecret: providerIntent.clientSecret,
      amount: session.total,
      currency: session.currency,
      status: providerIntent.status,
      idempotencyKey,
      metadata: {
        checkoutSessionId: session.id,
      },
    });

    await tx
      .update(checkoutSessions)
      .set({
        status: "payment_required",
        paymentProvider: providerIntent.provider,
        paymentIntentId: providerIntent.id,
        paymentIdempotencyKey: idempotencyKey,
      })
      .where(eq(checkoutSessions.id, session.id));
  });

  const [created] = await db.select().from(paymentAttempts).where(eq(paymentAttempts.id, attemptId));
  return created!;
}
