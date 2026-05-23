import { z } from "@hono/zod-openapi";
import { paginationQuerySchema } from "../../lib/pagination";

export const promotionStatusSchema = z.enum(["active", "inactive"]);
export const discountTypeSchema = z.enum(["fixed_amount", "percentage"]);

export const createPromotionSchema = z.object({
  name: z.string().trim().min(1).max(160),
  status: promotionStatusSchema.default("active"),
  discountType: discountTypeSchema,
  discountValue: z.number().int().positive(),
  currency: z.string().trim().length(3).optional(),
  minimumSubtotal: z.number().int().min(0).default(0),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().optional(),
  usageLimit: z.number().int().positive().optional(),
  code: z.string().trim().min(1).max(80).optional(),
});

export const updatePromotionSchema = createPromotionSchema.partial().refine(
  (input) => Object.keys(input).length > 0,
  "At least one promotion field is required",
);

export const createCouponSchema = z.object({
  code: z.string().trim().min(1).max(80),
  status: promotionStatusSchema.default("active"),
  usageLimit: z.number().int().positive().optional(),
});

export const listPromotionsQuerySchema = paginationQuerySchema.extend({
  status: promotionStatusSchema.optional(),
  search: z.string().trim().min(1).max(120).optional(),
});
