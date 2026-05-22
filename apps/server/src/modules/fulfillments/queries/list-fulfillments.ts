import { db } from "@ecommerce-platform/db";
import { fulfillments } from "@ecommerce-platform/db/schema";
import { asc, eq } from "drizzle-orm";
import { hydrateFulfillment } from "./get-fulfillment";

export async function listFulfillmentsForOrder(orderId: string) {
  const rows = await db
    .select()
    .from(fulfillments)
    .where(eq(fulfillments.orderId, orderId))
    .orderBy(asc(fulfillments.createdAt), asc(fulfillments.id));

  return Promise.all(rows.map(hydrateFulfillment));
}
