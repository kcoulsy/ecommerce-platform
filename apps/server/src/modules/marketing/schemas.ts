import { paginationQuerySchema } from "../../lib/pagination";
import { z } from "@hono/zod-openapi";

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

export const subscribeNewsletterSchema = z.object({
  email: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() : value),
    z.email().max(320),
  ),
});

export const crmContactTypeSchema = z.enum(["customer", "subscriber"]);

export const listCrmContactsQuerySchema = paginationQuerySchema.extend({
  search: z.string().min(1).max(120).optional(),
  marketingOptIn: queryBooleanSchema.optional(),
  type: crmContactTypeSchema.optional(),
});
