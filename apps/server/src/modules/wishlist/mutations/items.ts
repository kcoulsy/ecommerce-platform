import { db } from "@ecommerce-platform/db";
import { wishlistItems, wishlists } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { getWishlistForUser } from "../queries/get-wishlist";
import {
  assertCanDeleteWishlist,
  assertWishlistItem,
  assertWishlistProduct,
  createId,
  findWishlistItem,
} from "./helpers";

type AddWishlistItemInput = {
  productId: string;
  variantId?: string;
  note?: string;
};

export async function addWishlistItem(
  wishlistId: string,
  userId: string,
  input: AddWishlistItemInput,
) {
  await getWishlistForUser(wishlistId, userId);
  await assertWishlistProduct(input.productId, input.variantId);

  const existing = await findWishlistItem(wishlistId, input.productId, input.variantId);

  if (existing) {
    if (input.note !== undefined && input.note !== existing.note) {
      await db
        .update(wishlistItems)
        .set({ note: input.note })
        .where(eq(wishlistItems.id, existing.id));
    }

    return getWishlistForUser(wishlistId, userId);
  }

  await db.insert(wishlistItems).values({
    id: createId("witem"),
    wishlistId,
    productId: input.productId,
    variantId: input.variantId ?? null,
    note: input.note ?? null,
  });

  return getWishlistForUser(wishlistId, userId);
}

export async function removeWishlistItem(wishlistId: string, userId: string, itemId: string) {
  await getWishlistForUser(wishlistId, userId);
  const item = await assertWishlistItem(wishlistId, itemId);

  await db.delete(wishlistItems).where(eq(wishlistItems.id, item.id));

  return getWishlistForUser(wishlistId, userId);
}

export async function deleteWishlist(wishlistId: string, userId: string) {
  await getWishlistForUser(wishlistId, userId);
  await assertCanDeleteWishlist(wishlistId);
  await db.delete(wishlists).where(eq(wishlists.id, wishlistId));
}
