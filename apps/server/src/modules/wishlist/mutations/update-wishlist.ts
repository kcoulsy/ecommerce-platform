import { db } from "@ecommerce-platform/db";
import { wishlists } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { getWishlistForUser } from "../queries/get-wishlist";
import { createShareToken } from "./helpers";

type UpdateWishlistInput = {
  name?: string;
  visibility?: "private" | "shared";
};

export async function updateWishlist(
  wishlistId: string,
  userId: string,
  input: UpdateWishlistInput,
) {
  const current = await getWishlistForUser(wishlistId, userId);
  const nextVisibility = input.visibility ?? current.visibility;

  await db
    .update(wishlists)
    .set({
      name: input.name ?? current.name,
      visibility: nextVisibility,
      shareToken: nextVisibility === "shared" ? (current.shareToken ?? createShareToken()) : null,
    })
    .where(eq(wishlists.id, wishlistId));

  return getWishlistForUser(wishlistId, userId);
}
