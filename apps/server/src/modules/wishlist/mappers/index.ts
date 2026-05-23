import type { WishlistItemView, WishlistView } from "../types";

export function mapWishlist(wishlist: WishlistView) {
  return {
    id: wishlist.id,
    userId: wishlist.userId,
    customerId: wishlist.customerId,
    name: wishlist.name,
    isDefault: wishlist.isDefault,
    visibility: wishlist.visibility,
    shareToken: wishlist.visibility === "shared" ? wishlist.shareToken : null,
    items: wishlist.items.map(mapWishlistItem),
    createdAt: wishlist.createdAt.toISOString(),
    updatedAt: wishlist.updatedAt.toISOString(),
  };
}

export function mapWishlistSummary(wishlist: WishlistView) {
  return {
    id: wishlist.id,
    userId: wishlist.userId,
    customerId: wishlist.customerId,
    name: wishlist.name,
    isDefault: wishlist.isDefault,
    visibility: wishlist.visibility,
    shareToken: wishlist.visibility === "shared" ? wishlist.shareToken : null,
    itemCount: wishlist.items.length,
    createdAt: wishlist.createdAt.toISOString(),
    updatedAt: wishlist.updatedAt.toISOString(),
  };
}

function mapWishlistItem(item: WishlistItemView) {
  return {
    id: item.id,
    wishlistId: item.wishlistId,
    productId: item.productId,
    variantId: item.variantId,
    note: item.note,
    product: {
      id: item.product.id,
      name: item.product.name,
      slug: item.product.slug,
      description: item.product.description,
      status: item.product.status,
      imageUrl: item.variant?.mediaUrl ?? item.media?.url ?? null,
    },
    variant: item.variant
      ? {
          id: item.variant.id,
          sku: item.variant.sku,
          price: item.variant.price,
          currency: item.variant.currency,
          active: item.variant.active,
        }
      : null,
    createdAt: item.createdAt.toISOString(),
  };
}
