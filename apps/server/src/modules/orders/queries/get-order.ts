import { db } from "@ecommerce-platform/db";
import { orderEvents, orderItems, orders } from "@ecommerce-platform/db/schema";
import { asc, eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { OrderView } from "../types";

export async function getOrderById(orderId: string): Promise<OrderView> {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);

  if (!order) {
    throw notFound("ORDER_NOT_FOUND", "Order not found");
  }

  return hydrateOrder(order);
}

export async function getOrderByCheckoutSessionId(checkoutSessionId: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.checkoutSessionId, checkoutSessionId))
    .limit(1);

  return order ? hydrateOrder(order) : null;
}

export async function hydrateOrder(order: typeof orders.$inferSelect): Promise<OrderView> {
  const [items, events] = await Promise.all([
    db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id))
      .orderBy(asc(orderItems.createdAt), asc(orderItems.id)),
    db
      .select()
      .from(orderEvents)
      .where(eq(orderEvents.orderId, order.id))
      .orderBy(asc(orderEvents.createdAt), asc(orderEvents.id)),
  ]);

  return { ...order, items, events };
}
