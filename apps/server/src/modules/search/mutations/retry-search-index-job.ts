import { db } from "@ecommerce-platform/db";
import { searchIndexJobs } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { getSearchIndexJob } from "../queries/get-search-index-job";

export async function retrySearchIndexJob(id: string) {
  await getSearchIndexJob(id);

  const [job] = await db
    .update(searchIndexJobs)
    .set({
      status: "pending",
      errorMessage: null,
    })
    .where(eq(searchIndexJobs.id, id))
    .returning();

  return job!;
}
