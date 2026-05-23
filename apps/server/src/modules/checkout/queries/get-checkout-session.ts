import { db } from "@ecommerce-platform/db";
import { checkoutSessionItems, checkoutSessions, paymentAttempts } from "@ecommerce-platform/db/schema";
import { asc, desc, eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { CheckoutSessionView } from "../types";

export async function getCheckoutSessionById(
  checkoutSessionId: string,
): Promise<CheckoutSessionView> {
  const [session] = await db
    .select()
    .from(checkoutSessions)
    .where(eq(checkoutSessions.id, checkoutSessionId))
    .limit(1);

  if (!session) {
    throw notFound("CHECKOUT_SESSION_NOT_FOUND", "Checkout session not found");
  }

  const items = await db
    .select()
    .from(checkoutSessionItems)
    .where(eq(checkoutSessionItems.checkoutSessionId, session.id))
    .orderBy(asc(checkoutSessionItems.createdAt), asc(checkoutSessionItems.id));
  const [paymentAttempt] = await db
    .select({ clientSecret: paymentAttempts.providerClientSecret })
    .from(paymentAttempts)
    .where(eq(paymentAttempts.checkoutSessionId, session.id))
    .orderBy(desc(paymentAttempts.createdAt), desc(paymentAttempts.id))
    .limit(1);

  return { ...session, items, paymentClientSecret: paymentAttempt?.clientSecret ?? null };
}
