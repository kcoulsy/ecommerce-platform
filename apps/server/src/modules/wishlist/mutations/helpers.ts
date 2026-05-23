import { db } from "@ecommerce-platform/db";
import { products, variants, wishlistItems, wishlists } from "@ecommerce-platform/db/schema";
import { and, eq, isNull } from "drizzle-orm";
import { conflict, notFound } from "../../../lib/api-error";

export function createId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}

export function createShareToken() {
  return crypto.randomUUID().replaceAll("-", "");
}

export async function assertWishlistProduct(productId: string, variantId?: string) {
  const [product] = await db.select().from(products).where(eq(products.id, productId)).limit(1);

  if (!product) {
    throw notFound("PRODUCT_NOT_FOUND", "Product not found");
  }

  if (!variantId) {
    return { product, variant: null };
  }

  const [variant] = await db
    .select()
    .from(variants)
    .where(and(eq(variants.id, variantId), eq(variants.productId, productId)))
    .limit(1);

  if (!variant) {
    throw notFound("VARIANT_NOT_FOUND", "Variant not found");
  }

  return { product, variant };
}

export async function findWishlistItem(wishlistId: string, productId: string, variantId?: string) {
  const conditions = [
    eq(wishlistItems.wishlistId, wishlistId),
    eq(wishlistItems.productId, productId),
    variantId ? eq(wishlistItems.variantId, variantId) : isNull(wishlistItems.variantId),
  ];

  const [item] = await db
    .select()
    .from(wishlistItems)
    .where(and(...conditions))
    .limit(1);

  return item ?? null;
}

export async function assertWishlistItem(wishlistId: string, itemId: string) {
  const [item] = await db
    .select()
    .from(wishlistItems)
    .where(and(eq(wishlistItems.id, itemId), eq(wishlistItems.wishlistId, wishlistId)))
    .limit(1);

  if (!item) {
    throw notFound("WISHLIST_ITEM_NOT_FOUND", "Wishlist item not found");
  }

  return item;
}

export async function assertCanDeleteWishlist(wishlistId: string) {
  const [wishlist] = await db
    .select({ isDefault: wishlists.isDefault })
    .from(wishlists)
    .where(eq(wishlists.id, wishlistId))
    .limit(1);

  if (!wishlist) {
    throw notFound("WISHLIST_NOT_FOUND", "Wishlist not found");
  }

  if (wishlist.isDefault) {
    throw conflict("DEFAULT_WISHLIST_CONFLICT", "Default wishlist cannot be deleted");
  }
}
