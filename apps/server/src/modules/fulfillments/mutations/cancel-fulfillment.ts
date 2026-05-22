import { db } from "@ecommerce-platform/db";
import { fulfillments, orderItems } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { conflict } from "../../../lib/api-error";
import { getFulfillmentById } from "../queries/get-fulfillment";
import { createFulfillmentEvent, recalculateOrderFulfillmentStatus } from "./helpers";

export async function cancelFulfillment(
  fulfillmentId: string,
  options: { actorId?: string | null } = {},
) {
  const existing = await getFulfillmentById(fulfillmentId);

  if (existing.status === "cancelled") {
    throw conflict("FULFILLMENT_STATUS_CONFLICT", "Fulfillment is already cancelled");
  }

  await db.transaction(async (tx) => {
    for (const item of existing.items) {
      const [orderItem] = await tx
        .select()
        .from(orderItems)
        .where(eq(orderItems.id, item.orderItemId))
        .limit(1);

      await tx
        .update(orderItems)
        .set({
          quantityFulfilled: Math.max(0, (orderItem?.quantityFulfilled ?? 0) - item.quantity),
        })
        .where(eq(orderItems.id, item.orderItemId));
    }

    await tx
      .update(fulfillments)
      .set({
        status: "cancelled",
        cancelledAt: new Date(),
      })
      .where(eq(fulfillments.id, fulfillmentId));

    const fulfillmentStatus = await recalculateOrderFulfillmentStatus(tx, existing.orderId);

    await createFulfillmentEvent(tx, {
      orderId: existing.orderId,
      type: "fulfillment.cancelled",
      actorId: options.actorId,
      metadata: {
        fulfillmentId,
        fulfillmentStatus,
      },
    });
  });

  return getFulfillmentById(fulfillmentId);
}
