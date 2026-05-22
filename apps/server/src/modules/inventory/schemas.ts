import { paginationQuerySchema } from "../../lib/pagination";
import { z } from "@hono/zod-openapi";

export const inventoryPolicySchema = z.enum(["deny_when_out_of_stock", "allow_backorder"]);

export const inventoryStatusSchema = z.enum(["reserved", "released", "committed", "expired"]);

const queryBooleanSchema = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value;
  }

  const normalized = value.trim().toLowerCase();

  if (normalized === "true" || normalized === "1") {
    return true;
  }

  if (normalized === "false" || normalized === "0") {
    return false;
  }

  return value;
}, z.boolean());

export const listInventoryQuerySchema = paginationQuerySchema.extend({
  lowStock: queryBooleanSchema.optional(),
});

export const updateInventorySchema = z.object({
  quantityOnHand: z.number().int().min(0).optional(),
  quantityReserved: z.number().int().min(0).optional(),
  inventoryPolicy: inventoryPolicySchema.optional(),
  lowStockThreshold: z.number().int().min(0).optional(),
});

export const createInventoryAdjustmentSchema = z.object({
  delta: z
    .number()
    .int()
    .refine((value) => value !== 0, "Delta must not be zero"),
  reason: z.string().min(1).max(120),
  note: z.string().max(1_000).optional(),
});
