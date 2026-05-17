import { db } from "@ecommerce-platform/db";
import { searchIndexJobs } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";

export async function getSearchIndexJob(id: string) {
  const [job] = await db.select().from(searchIndexJobs).where(eq(searchIndexJobs.id, id)).limit(1);

  if (!job) {
    throw notFound("SEARCH_INDEX_JOB_NOT_FOUND", "Search index job not found");
  }

  return job;
}
