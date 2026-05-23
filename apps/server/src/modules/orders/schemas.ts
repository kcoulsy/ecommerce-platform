import { z } from "@hono/zod-openapi";
import { paginationQuerySchema } from "../../lib/pagination";

export const orderStatusSchema = z.enum([
  "pending",
  "paid",
  "processing",
  "fulfilled",
  "cancelled",
  "refunded",
]);

export const paymentStatusSchema = z.enum([
  "unpaid",
  "authorized",
  "paid",
  "failed",
  "refunded",
  "partially_refunded",
]);

export const fulfillmentStatusSchema = z.enum([
  "unfulfilled",
  "partially_fulfilled",
  "fulfilled",
  "cancelled",
]);

export const confirmPaymentSchema = z.object({
  checkoutSessionId: z.string().trim().min(1).max(160),
  paymentProvider: z.string().trim().min(1).max(80).default("stripe"),
  paymentIntentId: z.string().trim().min(1).max(160),
  verifiedPaymentStatus: z.enum(["paid", "failed"]),
  idempotencyKey: z.string().trim().min(1).max(160).optional(),
});

export const listOrdersQuerySchema = paginationQuerySchema.extend({
  status: orderStatusSchema.optional(),
  paymentStatus: paymentStatusSchema.optional(),
  fulfillmentStatus: fulfillmentStatusSchema.optional(),
  search: z.string().trim().min(1).max(120).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: orderStatusSchema.optional(),
  paymentStatus: paymentStatusSchema.optional(),
  fulfillmentStatus: fulfillmentStatusSchema.optional(),
});
