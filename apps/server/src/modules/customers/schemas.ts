import { paginationQuerySchema } from "../../lib/pagination";
import { z } from "@hono/zod-openapi";

export const customerStatusSchema = z.enum(["active", "disabled"]);
export const addressTypeSchema = z.enum(["shipping", "billing"]);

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

export const preferencesSchema = z.object({
  acceptsMarketingEmail: z.boolean().optional(),
  acceptsMarketingSms: z.boolean().optional(),
  marketingConsentAt: z.coerce.date().nullable().optional(),
  marketingConsentSource: z.string().min(1).max(120).nullable().optional(),
});

export const listCustomersQuerySchema = paginationQuerySchema.extend({
  status: customerStatusSchema.optional(),
  search: z.string().min(1).max(120).optional(),
  marketingOptIn: queryBooleanSchema.optional(),
});

export const createCustomerSchema = preferencesSchema.extend({
  userId: z.string().min(1),
  phone: z.string().min(1).max(40).nullable().optional(),
  status: customerStatusSchema.default("active"),
});

export const updateCustomerSchema = preferencesSchema.extend({
  phone: z.string().min(1).max(40).nullable().optional(),
  status: customerStatusSchema.optional(),
});

export const updateSelfCustomerSchema = preferencesSchema.extend({
  phone: z.string().min(1).max(40).nullable().optional(),
});

export const upsertCustomerAddressSchema = z.object({
  type: addressTypeSchema.default("shipping"),
  fullName: z.string().min(1).max(160),
  company: z.string().min(1).max(160).nullable().optional(),
  phone: z.string().min(1).max(40).nullable().optional(),
  line1: z.string().min(1).max(240),
  line2: z.string().min(1).max(240).nullable().optional(),
  city: z.string().min(1).max(120),
  region: z.string().min(1).max(120).nullable().optional(),
  postalCode: z.string().min(1).max(40).nullable().optional(),
  countryCode: z.string().length(2),
  isDefaultShipping: z.boolean().default(false),
  isDefaultBilling: z.boolean().default(false),
});

export const updateCustomerAddressSchema = upsertCustomerAddressSchema.partial();
