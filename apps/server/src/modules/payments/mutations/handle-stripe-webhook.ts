import { db } from "@ecommerce-platform/db";
import { checkoutSessions, paymentAttempts, paymentEvents } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { conflict } from "../../../lib/api-error";
import { releaseReservation } from "../../inventory";
import { createOrderFromCheckoutSession } from "../../orders/mutations/create-order-from-checkout";
import { getCheckoutSessionById } from "../../checkout/queries/get-checkout-session";
import { createPaymentId } from "./helpers";

type StripeWebhookEvent = {
  id: string;
  type: string;
  data?: {
    object?: {
      id?: string;
      status?: string;
      payment_intent?: string;
      amount?: number;
      amount_refunded?: number;
      last_payment_error?: { code?: string; message?: string };
      charges?: {
        data?: Array<{
          outcome?: { risk_level?: string; risk_score?: number; type?: string };
        }>;
      };
      metadata?: {
        checkoutSessionId?: string;
      };
    };
  };
};

export async function handleStripeWebhookEvent(event: StripeWebhookEvent) {
  const [existing] = await db
    .select()
    .from(paymentEvents)
    .where(eq(paymentEvents.providerEventId, event.id))
    .limit(1);

  if (existing) {
    return { duplicate: true, event: existing };
  }

  const object = event.data?.object ?? {};
  const paymentIntentId = object.id ?? object.payment_intent;
  const attempt = paymentIntentId ? await getPaymentAttemptByIntent(paymentIntentId) : null;
  const eventId = createPaymentId("pevt");

  try {
    if (event.type === "payment_intent.succeeded") {
      if (!attempt) {
        throw conflict("PAYMENT_ATTEMPT_NOT_FOUND", "Payment attempt not found");
      }

      const session = await getCheckoutSessionById(attempt.checkoutSessionId);
      const order = await createOrderFromCheckoutSession(session, {
        paymentProvider: "stripe",
        paymentIntentId: attempt.providerPaymentIntentId,
        verifiedPaymentStatus: "paid",
        idempotencyKey: `stripe:event:${event.id}`,
      });

      await db
        .update(paymentAttempts)
        .set({
          status: "succeeded",
          orderId: order.id,
          fraudStatus: object.charges?.data?.[0]?.outcome?.risk_level ?? null,
        })
        .where(eq(paymentAttempts.id, attempt.id));

      await insertPaymentEvent(eventId, event, attempt.id, order.id, "processed", null);
    } else if (event.type === "payment_intent.payment_failed") {
      if (!attempt) {
        throw conflict("PAYMENT_ATTEMPT_NOT_FOUND", "Payment attempt not found");
      }

      const session = await getCheckoutSessionById(attempt.checkoutSessionId);

      await db.transaction(async (tx) => {
        await tx
          .update(paymentAttempts)
          .set({
            status: "failed",
            failureCode: object.last_payment_error?.code ?? null,
            failureMessage: object.last_payment_error?.message ?? null,
          })
          .where(eq(paymentAttempts.id, attempt.id));

        await tx
          .update(checkoutSessions)
          .set({ status: "failed" })
          .where(eq(checkoutSessions.id, session.id));
      });

      await Promise.allSettled(
        session.items
          .filter((item) => item.reservationId)
          .map((item) => releaseReservation(item.reservationId!)),
      );

      await insertPaymentEvent(eventId, event, attempt.id, null, "processed", null);
    } else {
      await insertPaymentEvent(eventId, event, attempt?.id ?? null, null, "ignored", null);
    }
  } catch (error) {
    await insertPaymentEvent(
      eventId,
      event,
      attempt?.id ?? null,
      null,
      "failed",
      error instanceof Error ? error.message : "Webhook processing failed",
    );
    throw error;
  }

  const [created] = await db.select().from(paymentEvents).where(eq(paymentEvents.id, eventId));
  return { duplicate: false, event: created! };
}

async function getPaymentAttemptByIntent(providerPaymentIntentId: string) {
  const [attempt] = await db
    .select()
    .from(paymentAttempts)
    .where(eq(paymentAttempts.providerPaymentIntentId, providerPaymentIntentId))
    .limit(1);

  return attempt ?? null;
}

async function insertPaymentEvent(
  id: string,
  event: StripeWebhookEvent,
  paymentAttemptId: string | null,
  orderId: string | null,
  processingStatus: string,
  errorMessage: string | null,
) {
  await db.insert(paymentEvents).values({
    id,
    provider: "stripe",
    providerEventId: event.id,
    eventType: event.type,
    paymentAttemptId,
    orderId,
    payload: event as unknown as Record<string, unknown>,
    processingStatus,
    errorMessage,
    processedAt: new Date(),
  });
}
