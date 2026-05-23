import { db } from "@ecommerce-platform/db";
import { workerRuns } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";

export type JobResult = {
  jobName: string;
  processedCount: number;
  failedCount: number;
};

export function createJobId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}

export async function recordJobRun<T extends JobResult>(
  jobName: string,
  run: () => Promise<T>,
): Promise<T> {
  const runId = createJobId("wrun");

  await db.insert(workerRuns).values({
    id: runId,
    jobName,
    status: "running",
  });

  try {
    const result = await run();

    await db
      .update(workerRuns)
      .set({
        status: "completed",
        processedCount: result.processedCount,
        failedCount: result.failedCount,
        finishedAt: new Date(),
      })
      .where(eq(workerRuns.id, runId));

    return result;
  } catch (error) {
    await db
      .update(workerRuns)
      .set({
        status: "failed",
        failedCount: 1,
        errorMessage: error instanceof Error ? error.message : "Job failed",
        finishedAt: new Date(),
      })
      .where(eq(workerRuns.id, runId));

    throw error;
  }
}
