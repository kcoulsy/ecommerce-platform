import type { searchIndexJobs } from "@ecommerce-platform/db/schema";

export type SearchIndexJobRow = typeof searchIndexJobs.$inferSelect;

export type SearchIndexJobType =
  | "product_reindex"
  | "variant_reindex"
  | "full_reindex"
  | "remove_product"
  | "remove_variant";

export type SearchIndexJobStatus = "pending" | "processing" | "completed" | "failed";
