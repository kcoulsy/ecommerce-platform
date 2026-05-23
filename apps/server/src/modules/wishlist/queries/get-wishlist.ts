import { db } from "@ecommerce-platform/db";
import {
  productMedia,
  products,
  variants,
  wishlistItems,
  wishlists,
} from "@ecommerce-platform/db/schema";
import { and, asc, eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { WishlistItemView, WishlistView } from "../types";

export async function getWishlistById(wishlistId: string): Promise<WishlistView> {
  const [wishlist] = await db.select().from(wishlists).where(eq(wishlists.id, wishlistId)).limit(1);

  if (!wishlist) {
    throw notFound("WISHLIST_NOT_FOUND", "Wishlist not found");
  }

  return hydrateWishlist(wishlist);
}

export async function getWishlistForUser(
  wishlistId: string,
  userId: string,
): Promise<WishlistView> {
  const [wishlist] = await db
    .select()
    .from(wishlists)
    .where(and(eq(wishlists.id, wishlistId), eq(wishlists.userId, userId)))
    .limit(1);

  if (!wishlist) {
    throw notFound("WISHLIST_NOT_FOUND", "Wishlist not found");
  }

  return hydrateWishlist(wishlist);
}

export async function getSharedWishlist(shareToken: string): Promise<WishlistView> {
  const [wishlist] = await db
    .select()
    .from(wishlists)
    .where(and(eq(wishlists.shareToken, shareToken), eq(wishlists.visibility, "shared")))
    .limit(1);

  if (!wishlist) {
    throw notFound("WISHLIST_NOT_FOUND", "Wishlist not found");
  }

  const hydrated = await hydrateWishlist(wishlist);

  return {
    ...hydrated,
    items: hydrated.items.filter(
      (item) => item.product.status === "active" && (!item.variant || item.variant.active),
    ),
  };
}

export async function hydrateWishlist(
  wishlist: typeof wishlists.$inferSelect,
): Promise<WishlistView> {
  const itemRows = await db
    .select({
      item: wishlistItems,
      product: {
        id: products.id,
        name: products.name,
        slug: products.slug,
        description: products.description,
        status: products.status,
      },
      variant: {
        id: variants.id,
        sku: variants.sku,
        price: variants.price,
        currency: variants.currency,
        active: variants.active,
        mediaUrl: variants.mediaUrl,
      },
    })
    .from(wishlistItems)
    .innerJoin(products, eq(products.id, wishlistItems.productId))
    .leftJoin(variants, eq(variants.id, wishlistItems.variantId))
    .where(eq(wishlistItems.wishlistId, wishlist.id))
    .orderBy(asc(wishlistItems.createdAt), asc(wishlistItems.id));

  const items: WishlistItemView[] = [];

  for (const row of itemRows) {
    const [media] = await db
      .select({ url: productMedia.url, alt: productMedia.alt })
      .from(productMedia)
      .where(eq(productMedia.productId, row.product.id))
      .orderBy(asc(productMedia.sortOrder), asc(productMedia.createdAt))
      .limit(1);

    items.push({
      ...row.item,
      product: row.product,
      variant: row.variant?.id ? row.variant : null,
      media: media ?? null,
    });
  }

  return { ...wishlist, items };
}
