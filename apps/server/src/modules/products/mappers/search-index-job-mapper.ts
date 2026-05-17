import type { SearchIndexJobRow } from "../types";

export function mapSearchIndexJob(job: SearchIndexJobRow) {
  return {
    id: job.id,
    jobType: job.jobType,
    relatedProductId: job.relatedProductId,
    relatedVariantId: job.relatedVariantId,
    status: job.status,
    attemptCount: job.attemptCount,
    errorMessage: job.errorMessage,
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
  };
}
