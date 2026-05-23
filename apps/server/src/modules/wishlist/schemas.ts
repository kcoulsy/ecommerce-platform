import { paginationQuerySchema } from "../../lib/pagination";
import { z } from "@hono/zod-openapi";

export const listWishlistsQuerySchema = paginationQuerySchema;

export const createWishlistSchema = z.object({
  name: z.string().trim().min(1).max(120).default("Wishlist"),
  visibility: z.enum(["private", "shared"]).default("private"),
});

export const updateWishlistSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    visibility: z.enum(["private", "shared"]).optional(),
  })
  .refine((input) => input.name !== undefined || input.visibility !== undefined, {
    message: "At least one field is required",
  });

export const addWishlistItemSchema = z.object({
  productId: z.string().trim().min(1),
  variantId: z.string().trim().min(1).optional(),
  note: z.string().trim().max(500).optional(),
});

export const moveWishlistItemToCartSchema = z.object({
  quantity: z.number().int().positive().default(1),
  removeFromWishlist: z.boolean().default(true),
});
