import { env } from "@ecommerce-platform/env/server";
import { db } from "@ecommerce-platform/db";
import { cartItems, carts, checkoutSessions } from "@ecommerce-platform/db/schema";
import { and, inArray, eq, lte } from "drizzle-orm";
import {
  releaseExpiredReservations,
  releaseReservation,
} from "../inventory/mutations/reservations";
import { getCheckoutSessionById } from "../checkout/queries/get-checkout-session";
import { recordJobRun } from "./helpers";

export async function runReleaseExpiredReservationsJob() {
  return recordJobRun("release-expired-reservations", async () => {
    const released = await releaseExpiredReservations();

    return {
      jobName: "release-expired-reservations",
      processedCount: released.length,
      failedCount: 0,
    };
  });
}

export async function runExpireCheckoutSessionsJob(now = new Date()) {
  return recordJobRun("expire-checkout-sessions", async () => {
    const expired = await db
      .select({ id: checkoutSessions.id })
      .from(checkoutSessions)
      .where(
        and(
          lte(checkoutSessions.expiresAt, now),
          inArray(checkoutSessions.status, ["created", "shipping_selected", "payment_required"]),
        ),
      );
    let processedCount = 0;

    for (const row of expired) {
      const session = await getCheckoutSessionById(row.id);

      await Promise.allSettled(
        session.items
          .filter((item) => item.reservationId)
          .map((item) => releaseReservation(item.reservationId!)),
      );

      await db
        .update(checkoutSessions)
        .set({ status: "expired" })
        .where(eq(checkoutSessions.id, session.id));

      processedCount += 1;
    }

    return { jobName: "expire-checkout-sessions", processedCount, failedCount: 0 };
  });
}

export async function runAbandonedCartCleanupJob(now = new Date()) {
  return recordJobRun("abandoned-cart-cleanup", async () => {
    const staleBefore = new Date(
      now.getTime() - env.CART_ABANDON_AFTER_MINUTES * 60 * 1000,
    );

    const staleCarts = await db
      .select({ id: carts.id })
      .from(carts)
      .where(and(eq(carts.status, "active"), lte(carts.updatedAt, staleBefore)));

    for (const cart of staleCarts) {
      await db.transaction(async (tx) => {
        await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));
        await tx.update(carts).set({ status: "abandoned" }).where(eq(carts.id, cart.id));
      });
    }

    return {
      jobName: "abandoned-cart-cleanup",
      processedCount: staleCarts.length,
      failedCount: 0,
    };
  });
}
