import { db } from "@ecommerce-platform/db";
import { fulfillments } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { conflict } from "../../../lib/api-error";
import { getFulfillmentById } from "../queries/get-fulfillment";
import type { updateFulfillmentSchema } from "../schemas";
import { createFulfillmentEvent } from "./helpers";
import type { z } from "zod";

type UpdateFulfillmentInput = z.infer<typeof updateFulfillmentSchema>;

export async function updateFulfillment(
  fulfillmentId: string,
  input: UpdateFulfillmentInput,
  options: { actorId?: string | null } = {},
) {
  const existing = await getFulfillmentById(fulfillmentId);

  if (existing.status === "cancelled") {
    throw conflict("FULFILLMENT_STATUS_CONFLICT", "Cancelled fulfillments cannot be updated");
  }

  if (
    input.carrier === undefined &&
    input.trackingNumber === undefined &&
    input.trackingUrl === undefined &&
    input.shippedAt === undefined
  ) {
    throw conflict("FULFILLMENT_UPDATE_CONFLICT", "At least one fulfillment field is required");
  }

  await db.transaction(async (tx) => {
    await tx
      .update(fulfillments)
      .set({
        ...(input.carrier !== undefined ? { carrier: input.carrier } : {}),
        ...(input.trackingNumber !== undefined ? { trackingNumber: input.trackingNumber } : {}),
        ...(input.trackingUrl !== undefined ? { trackingUrl: input.trackingUrl } : {}),
        ...(input.shippedAt !== undefined ? { shippedAt: new Date(input.shippedAt) } : {}),
      })
      .where(eq(fulfillments.id, fulfillmentId));

    await createFulfillmentEvent(tx, {
      orderId: existing.orderId,
      type: "fulfillment.updated",
      actorId: options.actorId,
      metadata: { fulfillmentId, ...input },
    });
  });

  return getFulfillmentById(fulfillmentId);
}
