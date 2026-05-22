import { db } from "@ecommerce-platform/db";
import { orders } from "@ecommerce-platform/db/schema";
import { and, desc, eq, like, lt, or } from "drizzle-orm";
import { decodeCursor, pageInfoFor } from "../../../lib/pagination";
import type { listOrdersQuerySchema } from "../schemas";
import { hydrateOrder } from "./get-order";
import type { z } from "zod";

type ListOrdersInput = z.infer<typeof listOrdersQuerySchema> & {
  userId?: string | null;
};

export async function listOrders(input: ListOrdersInput) {
  const cursor = decodeCursor(input.cursor);
  const conditions = [];

  if (input.userId) {
    conditions.push(eq(orders.userId, input.userId));
  }

  if (input.status) {
    conditions.push(eq(orders.status, input.status));
  }

  if (input.paymentStatus) {
    conditions.push(eq(orders.paymentStatus, input.paymentStatus));
  }

  if (input.fulfillmentStatus) {
    conditions.push(eq(orders.fulfillmentStatus, input.fulfillmentStatus));
  }

  if (input.search) {
    const term = `%${input.search}%`;
    conditions.push(or(like(orders.orderNumber, term), like(orders.paymentIntentId, term)));
  }

  if (cursor) {
    conditions.push(
      or(
        lt(orders.createdAt, cursor.createdAt),
        and(eq(orders.createdAt, cursor.createdAt), lt(orders.id, cursor.id)),
      ),
    );
  }

  const rows = await db
    .select()
    .from(orders)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(orders.createdAt), desc(orders.id))
    .limit(input.limit + 1);

  const page = pageInfoFor(rows, input.limit);

  return {
    data: await Promise.all(page.data.map(hydrateOrder)),
    pageInfo: page.pageInfo,
  };
}
