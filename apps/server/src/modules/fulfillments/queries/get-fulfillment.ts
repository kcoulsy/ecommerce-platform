import { db } from "@ecommerce-platform/db";
import { fulfillmentItems, fulfillments } from "@ecommerce-platform/db/schema";
import { asc, eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { FulfillmentView } from "../types";

export async function getFulfillmentById(fulfillmentId: string): Promise<FulfillmentView> {
  const [fulfillment] = await db
    .select()
    .from(fulfillments)
    .where(eq(fulfillments.id, fulfillmentId))
    .limit(1);

  if (!fulfillment) {
    throw notFound("FULFILLMENT_NOT_FOUND", "Fulfillment not found");
  }

  return hydrateFulfillment(fulfillment);
}

export async function hydrateFulfillment(
  fulfillment: typeof fulfillments.$inferSelect,
): Promise<FulfillmentView> {
  const items = await db
    .select()
    .from(fulfillmentItems)
    .where(eq(fulfillmentItems.fulfillmentId, fulfillment.id))
    .orderBy(asc(fulfillmentItems.createdAt), asc(fulfillmentItems.id));

  return { ...fulfillment, items };
}
