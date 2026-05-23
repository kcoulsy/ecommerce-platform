import { db } from "@ecommerce-platform/db";
import { searchIndexJobs } from "@ecommerce-platform/db/schema";
import { and, desc, eq, lt, or } from "drizzle-orm";
import { decodeCursor, pageInfoFor, type Cursor } from "../../../lib/pagination";
import type { listSearchIndexJobsQuerySchema } from "../schemas";
import type { z } from "zod";

type ListSearchIndexJobsInput = z.infer<typeof listSearchIndexJobsQuerySchema>;

function cursorWhere(cursor: Cursor | undefined) {
  if (!cursor) {
    return undefined;
  }

  return or(
    lt(searchIndexJobs.createdAt, cursor.createdAt),
    and(eq(searchIndexJobs.createdAt, cursor.createdAt), lt(searchIndexJobs.id, cursor.id)),
  );
}

export async function listSearchIndexJobs(input: ListSearchIndexJobsInput) {
  const cursor = decodeCursor(input.cursor);
  const conditions = [];
  const cursorCondition = cursorWhere(cursor);

  if (input.jobType) {
    conditions.push(eq(searchIndexJobs.jobType, input.jobType));
  }

  if (input.status) {
    conditions.push(eq(searchIndexJobs.status, input.status));
  }

  if (input.relatedProductId) {
    conditions.push(eq(searchIndexJobs.relatedProductId, input.relatedProductId));
  }

  if (input.relatedVariantId) {
    conditions.push(eq(searchIndexJobs.relatedVariantId, input.relatedVariantId));
  }

  if (cursorCondition) {
    conditions.push(cursorCondition);
  }

  const rows = await db
    .select()
    .from(searchIndexJobs)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(searchIndexJobs.createdAt), desc(searchIndexJobs.id))
    .limit(input.limit + 1);

  return pageInfoFor(rows, input.limit);
}
