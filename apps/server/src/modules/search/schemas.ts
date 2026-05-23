import { paginationQuerySchema } from "../../lib/pagination";
import { z } from "@hono/zod-openapi";

export const searchIndexJobTypeSchema = z.enum([
  "product_reindex",
  "variant_reindex",
  "full_reindex",
  "remove_product",
  "remove_variant",
]);

export const searchIndexJobStatusSchema = z.enum(["pending", "processing", "completed", "failed"]);

export const createSearchIndexJobSchema = z.object({
  jobType: searchIndexJobTypeSchema.default("full_reindex"),
  relatedProductId: z.string().min(1).optional(),
  relatedVariantId: z.string().min(1).optional(),
});

export const listSearchIndexJobsQuerySchema = paginationQuerySchema.extend({
  jobType: searchIndexJobTypeSchema.optional(),
  status: searchIndexJobStatusSchema.optional(),
  relatedProductId: z.string().min(1).optional(),
  relatedVariantId: z.string().min(1).optional(),
});
