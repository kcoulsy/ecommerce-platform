import { z } from "@hono/zod-openapi";
import { shippingAddressSchema, shippingMethodSchema } from "../cart/schemas";

export const checkoutSessionStatusSchema = z.enum([
  "created",
  "shipping_selected",
  "payment_required",
  "payment_processing",
  "completed",
  "expired",
  "failed",
]);

export const updateCheckoutShippingAddressSchema = shippingAddressSchema;
export const updateCheckoutShippingMethodSchema = shippingMethodSchema;

export const createPaymentIntentSchema = z
  .object({
    idempotencyKey: z.string().trim().min(1).max(160).optional(),
  })
  .optional()
  .default({});
