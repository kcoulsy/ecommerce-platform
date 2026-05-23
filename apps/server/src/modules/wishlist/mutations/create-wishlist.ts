import { db } from "@ecommerce-platform/db";
import { wishlists } from "@ecommerce-platform/db/schema";
import { and, eq } from "drizzle-orm";
import { getWishlistById } from "../queries/get-wishlist";
import { createId, createShareToken } from "./helpers";

type CreateWishlistInput = {
  name?: string;
  visibility?: "private" | "shared";
  isDefault?: boolean;
  customerId?: string | null;
};

export async function createWishlistForUser(userId: string, input: CreateWishlistInput = {}) {
  const [wishlist] = await db
    .insert(wishlists)
    .values({
      id: createId("wish"),
      userId,
      customerId: input.customerId ?? null,
      name: input.name ?? "Wishlist",
      visibility: input.visibility ?? "private",
      shareToken: input.visibility === "shared" ? createShareToken() : null,
      isDefault: input.isDefault ?? false,
    })
    .returning();

  return getWishlistById(wishlist!.id);
}

export async function getOrCreateDefaultWishlistForUser(
  userId: string,
  customerId?: string | null,
) {
  const [existing] = await db
    .select({ id: wishlists.id })
    .from(wishlists)
    .where(and(eq(wishlists.userId, userId), eq(wishlists.isDefault, true)))
    .limit(1);

  if (existing) {
    return getWishlistById(existing.id);
  }

  return createWishlistForUser(userId, { customerId, isDefault: true });
}
