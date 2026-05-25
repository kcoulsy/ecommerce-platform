import { db } from "@ecommerce-platform/db";
import { checkoutSessionItems, checkoutSessions, paymentAttempts } from "@ecommerce-platform/db/schema";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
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

const reusableCheckoutStatuses = [
  "created",
  "shipping_selected",
  "payment_required",
  "payment_processing",
];

export async function getReusableCheckoutSession(input: {
  cartId?: string | null;
  userId?: string | null;
}) {
  const session =
    (input.cartId ? await getLatestReusableCheckoutSessionByCartId(input.cartId) : null) ??
    (input.userId ? await getLatestReusableCheckoutSessionByUserId(input.userId) : null);

  if (!session || session.expiresAt <= new Date()) {
    return null;
  }

  return getCheckoutSessionById(session.id);
}

async function getLatestReusableCheckoutSessionByCartId(cartId: string) {
  const [session] = await db
    .select()
    .from(checkoutSessions)
    .where(
      and(
        eq(checkoutSessions.cartId, cartId),
        inArray(checkoutSessions.status, reusableCheckoutStatuses),
      ),
    )
    .orderBy(desc(checkoutSessions.createdAt), desc(checkoutSessions.id));

  return session ?? null;
}

async function getLatestReusableCheckoutSessionByUserId(userId: string) {
  const [session] = await db
    .select()
    .from(checkoutSessions)
    .where(
      and(
        eq(checkoutSessions.userId, userId),
        inArray(checkoutSessions.status, reusableCheckoutStatuses),
      ),
    )
    .orderBy(desc(checkoutSessions.createdAt), desc(checkoutSessions.id));

  return session ?? null;
}
