import { z } from "zod";
import { invalidCursor } from "./api-error";

export const paginationQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(24),
});

export type Cursor = {
  createdAt: Date;
  id: string;
};

export function encodeCursor(cursor: Cursor) {
  return Buffer.from(
    JSON.stringify({
      createdAt: cursor.createdAt.toISOString(),
      id: cursor.id,
    }),
  ).toString("base64url");
}

export function decodeCursor(value: string | undefined): Cursor | undefined {
  if (!value) {
    return undefined;
  }

  try {
    const parsed = z
      .object({
        createdAt: z.coerce.date(),
        id: z.string().min(1),
      })
      .parse(JSON.parse(Buffer.from(value, "base64url").toString("utf8")));

    return parsed;
  } catch {
    throw invalidCursor("Invalid pagination cursor");
  }
}

export function pageInfoFor<T extends { createdAt: Date; id: string }>(rows: T[], limit: number) {
  const hasNextPage = rows.length > limit;
  const data = hasNextPage ? rows.slice(0, limit) : rows;
  const last = data.at(-1);

  return {
    data,
    pageInfo: {
      nextCursor: last && hasNextPage ? encodeCursor(last) : null,
      hasNextPage,
    },
  };
}
