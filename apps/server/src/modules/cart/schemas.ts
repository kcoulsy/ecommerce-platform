import { z } from "@hono/zod-openapi";

export const addCartItemSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.number().int().positive(),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(0),
});

export const updateCouponSchema = z.object({
  couponCode: z.string().trim().min(1).max(80),
});

export const shippingAddressSchema = z.object({
  name: z.string().trim().max(160).optional(),
  line1: z.string().trim().max(240).optional(),
  line2: z.string().trim().max(240).optional(),
  city: z.string().trim().max(120).optional(),
  region: z.string().trim().max(120).optional(),
  postalCode: z.string().trim().max(40).optional(),
  country: z.string().trim().length(2).optional(),
  phone: z.string().trim().max(40).optional(),
});

export const shippingMethodSchema = z.object({
  id: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(320).optional(),
});
