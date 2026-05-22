import { db } from "@ecommerce-platform/db";
import { fulfillmentItems, fulfillments, orderItems } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { conflict } from "../../../lib/api-error";
import { getOrderById } from "../../orders/queries/get-order";
import { getFulfillmentById } from "../queries/get-fulfillment";
import type { createFulfillmentSchema } from "../schemas";
import {
  createFulfillmentEvent,
  createFulfillmentId,
  recalculateOrderFulfillmentStatus,
} from "./helpers";
import type { z } from "zod";

type CreateFulfillmentInput = z.infer<typeof createFulfillmentSchema>;

export async function createFulfillment(
  orderId: string,
  input: CreateFulfillmentInput,
  options: { actorId?: string | null } = {},
) {
  await getOrderById(orderId);
  const requestedItems = aggregateRequestedItems(input.items);

  const fulfillmentId = await db.transaction(async (tx) => {
    const currentOrderItems = await tx
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));

    for (const [orderItemId, quantity] of requestedItems) {
      const orderItem = currentOrderItems.find((item) => item.id === orderItemId);

      if (!orderItem) {
        throw conflict("FULFILLMENT_ITEM_CONFLICT", "Fulfillment item does not belong to order");
      }

      if (orderItem.quantityFulfilled + quantity > orderItem.quantity) {
        throw conflict("FULFILLMENT_QUANTITY_CONFLICT", "Fulfillment quantity exceeds order item");
      }
    }

    const [fulfillment] = await tx
      .insert(fulfillments)
      .values({
        id: createFulfillmentId("ful"),
        orderId,
        carrier: input.carrier ?? null,
        trackingNumber: input.trackingNumber ?? null,
        trackingUrl: input.trackingUrl ?? null,
        shippedAt: input.shippedAt ? new Date(input.shippedAt) : new Date(),
      })
      .returning();

    for (const [orderItemId, quantity] of requestedItems) {
      const orderItem = currentOrderItems.find((item) => item.id === orderItemId)!;

      await tx
        .update(orderItems)
        .set({ quantityFulfilled: orderItem.quantityFulfilled + quantity })
        .where(eq(orderItems.id, orderItemId));

      await tx.insert(fulfillmentItems).values({
        id: createFulfillmentId("fulitem"),
        fulfillmentId: fulfillment!.id,
        orderItemId,
        quantity,
      });
    }

    const fulfillmentStatus = await recalculateOrderFulfillmentStatus(tx, orderId);

    await createFulfillmentEvent(tx, {
      orderId,
      type: "fulfillment.created",
      actorId: options.actorId,
      metadata: {
        fulfillmentId: fulfillment!.id,
        fulfillmentStatus,
      },
    });

    return fulfillment!.id;
  });

  return getFulfillmentById(fulfillmentId);
}

function aggregateRequestedItems(items: CreateFulfillmentInput["items"]) {
  const requestedItems = new Map<string, number>();

  for (const item of items) {
    requestedItems.set(
      item.orderItemId,
      (requestedItems.get(item.orderItemId) ?? 0) + item.quantity,
    );
  }

  return requestedItems;
}
