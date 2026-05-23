import { db } from "@ecommerce-platform/db";
import { searchIndexJobs } from "@ecommerce-platform/db/schema";
import type { SearchIndexJobType } from "../types";

type CreateSearchIndexJobInput = {
  jobType: SearchIndexJobType;
  relatedProductId?: string | null;
  relatedVariantId?: string | null;
};

export function createId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}

export async function createSearchIndexJob(input: CreateSearchIndexJobInput) {
  const [job] = await db
    .insert(searchIndexJobs)
    .values({
      id: createId("sij"),
      jobType: input.jobType,
      relatedProductId: input.relatedProductId ?? null,
      relatedVariantId: input.relatedVariantId ?? null,
    })
    .returning();

  return job!;
}
