import { db } from "@ecommerce-platform/db";
import {
  fulfillmentItems,
  fulfillments,
  orderEvents,
  orderItems,
  orders,
} from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import { createOrderId } from "../../orders/mutations/helpers";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function createFulfillmentId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}

export async function assertFulfillmentExists(fulfillmentId: string) {
  const [fulfillment] = await db
    .select()
    .from(fulfillments)
    .where(eq(fulfillments.id, fulfillmentId))
    .limit(1);

  if (!fulfillment) {
    throw notFound("FULFILLMENT_NOT_FOUND", "Fulfillment not found");
  }

  return fulfillment;
}

export async function recalculateOrderFulfillmentStatus(tx: Transaction, orderId: string) {
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  const totalQuantity = items.reduce((total, item) => total + item.quantity, 0);
  const fulfilledQuantity = items.reduce((total, item) => total + item.quantityFulfilled, 0);
  const fulfillmentStatus =
    fulfilledQuantity === 0
      ? "unfulfilled"
      : fulfilledQuantity >= totalQuantity
        ? "fulfilled"
        : "partially_fulfilled";

  await tx.update(orders).set({ fulfillmentStatus }).where(eq(orders.id, orderId));

  return fulfillmentStatus;
}

export async function createFulfillmentEvent(
  tx: Transaction,
  input: {
    orderId: string;
    type: string;
    actorId?: string | null;
    metadata?: Record<string, unknown>;
  },
) {
  await tx.insert(orderEvents).values({
    id: createOrderId("oevt"),
    orderId: input.orderId,
    type: input.type,
    actorId: input.actorId ?? null,
    metadata: input.metadata ?? null,
  });
}

export async function loadFulfillmentItems(tx: Transaction, fulfillmentId: string) {
  return tx
    .select()
    .from(fulfillmentItems)
    .where(eq(fulfillmentItems.fulfillmentId, fulfillmentId));
}
