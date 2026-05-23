import { db } from "@ecommerce-platform/db";
import { wishlists } from "@ecommerce-platform/db/schema";
import { and, asc, desc, eq, gt, or } from "drizzle-orm";
import { decodeCursor, pageInfoFor } from "../../../lib/pagination";
import { hydrateWishlist } from "./get-wishlist";
import type { listWishlistsQuerySchema } from "../schemas";
import type { z } from "zod";

type ListWishlistsInput = z.infer<typeof listWishlistsQuerySchema>;

export async function listWishlistsForUser(userId: string, input: ListWishlistsInput) {
  const cursor = decodeCursor(input.cursor);
  const conditions = [eq(wishlists.userId, userId)];

  if (cursor) {
    const [cursorWishlist] = await db
      .select({ isDefault: wishlists.isDefault })
      .from(wishlists)
      .where(and(eq(wishlists.userId, userId), eq(wishlists.id, cursor.id)))
      .limit(1);

    if (cursorWishlist?.isDefault) {
      conditions.push(eq(wishlists.isDefault, false));
    } else {
      conditions.push(
        and(
          eq(wishlists.isDefault, false),
          or(
            gt(wishlists.createdAt, cursor.createdAt),
            and(eq(wishlists.createdAt, cursor.createdAt), gt(wishlists.id, cursor.id)),
          ),
        )!,
      );
    }
  }

  const rows = await db
    .select()
    .from(wishlists)
    .where(and(...conditions))
    .orderBy(desc(wishlists.isDefault), asc(wishlists.createdAt), asc(wishlists.id))
    .limit(input.limit + 1);

  const page = pageInfoFor(rows, input.limit);

  return {
    data: await Promise.all(page.data.map(hydrateWishlist)),
    pageInfo: page.pageInfo,
  };
}
