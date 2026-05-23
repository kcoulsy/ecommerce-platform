import { db } from "@ecommerce-platform/db";
import { promotions } from "@ecommerce-platform/db/schema";
import { and, desc, eq, like, lt, or } from "drizzle-orm";
import { decodeCursor, pageInfoFor, type Cursor } from "../../../lib/pagination";
import type { listPromotionsQuerySchema } from "../schemas";
import { getPromotionById } from "./get-promotion";
import type { z } from "zod";

type ListPromotionsInput = z.infer<typeof listPromotionsQuerySchema>;

function cursorWhere(cursor: Cursor | undefined) {
  if (!cursor) {
    return undefined;
  }

  return or(
    lt(promotions.createdAt, cursor.createdAt),
    and(eq(promotions.createdAt, cursor.createdAt), lt(promotions.id, cursor.id)),
  );
}

export async function listPromotions(input: ListPromotionsInput) {
  const cursor = decodeCursor(input.cursor);
  const conditions = [];
  const cursorCondition = cursorWhere(cursor);

  if (input.status) {
    conditions.push(eq(promotions.status, input.status));
  }

  if (input.search) {
    conditions.push(like(promotions.name, `%${input.search}%`));
  }

  if (cursorCondition) {
    conditions.push(cursorCondition);
  }

  const rows = await db
    .select({ id: promotions.id, createdAt: promotions.createdAt })
    .from(promotions)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(promotions.createdAt), desc(promotions.id))
    .limit(input.limit + 1);

  const page = pageInfoFor(rows, input.limit);
  const data = await Promise.all(page.data.map((row) => getPromotionById(row.id)));

  return { ...page, data };
}
