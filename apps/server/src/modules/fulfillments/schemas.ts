import { z } from "@hono/zod-openapi";

const trackingField = z.string().trim().min(1).max(240);

export const fulfillmentStatusSchema = z.enum(["shipped", "cancelled"]);

export const createFulfillmentSchema = z.object({
  carrier: trackingField.optional(),
  trackingNumber: trackingField.optional(),
  trackingUrl: trackingField.url().optional(),
  shippedAt: z.string().datetime().optional(),
  items: z
    .array(
      z.object({
        orderItemId: z.string().trim().min(1),
        quantity: z.number().int().positive(),
      }),
    )
    .min(1),
});

export const updateFulfillmentSchema = z.object({
  carrier: trackingField.nullable().optional(),
  trackingNumber: trackingField.nullable().optional(),
  trackingUrl: trackingField.url().nullable().optional(),
  shippedAt: z.string().datetime().optional(),
});
