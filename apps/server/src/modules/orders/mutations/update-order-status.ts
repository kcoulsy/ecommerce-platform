import { db } from "@ecommerce-platform/db";
import { orderEvents, orders } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { conflict } from "../../../lib/api-error";
import { getOrderById } from "../queries/get-order";
import type { updateOrderStatusSchema } from "../schemas";
import { createOrderId } from "./helpers";
import type { z } from "zod";

type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export async function updateOrderStatus(
  orderId: string,
  input: UpdateOrderStatusInput,
  options: { actorId?: string | null } = {},
) {
  if (!input.status && !input.paymentStatus && !input.fulfillmentStatus) {
    throw conflict("ORDER_STATUS_CONFLICT", "At least one status field is required");
  }

  const existing = await getOrderById(orderId);

  if (input.status === "cancelled" && existing.paymentStatus === "paid") {
    throw conflict(
      "ORDER_CANCELLATION_CONFLICT",
      "Paid orders must be refunded or explicitly handled before cancellation",
    );
  }

  await db.transaction(async (tx) => {
    await tx
      .update(orders)
      .set({
        ...(input.status ? { status: input.status } : {}),
        ...(input.paymentStatus ? { paymentStatus: input.paymentStatus } : {}),
        ...(input.fulfillmentStatus ? { fulfillmentStatus: input.fulfillmentStatus } : {}),
      })
      .where(eq(orders.id, orderId));

    await tx.insert(orderEvents).values({
      id: createOrderId("oevt"),
      orderId,
      type: "order.status_updated",
      actorId: options.actorId ?? null,
      metadata: input,
    });
  });

  return getOrderById(orderId);
}
