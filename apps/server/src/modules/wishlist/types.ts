import type {
  productMedia,
  products,
  variants,
  wishlistItems,
  wishlists,
} from "@ecommerce-platform/db/schema";

export type WishlistRow = typeof wishlists.$inferSelect;
export type WishlistItemRow = typeof wishlistItems.$inferSelect;
export type WishlistProductRow = Pick<
  typeof products.$inferSelect,
  "id" | "name" | "slug" | "description" | "status"
>;
export type WishlistVariantRow = Pick<
  typeof variants.$inferSelect,
  "id" | "sku" | "price" | "currency" | "active" | "mediaUrl"
>;
export type WishlistMediaRow = Pick<typeof productMedia.$inferSelect, "url" | "alt">;

export type WishlistItemView = WishlistItemRow & {
  product: WishlistProductRow;
  variant: WishlistVariantRow | null;
  media: WishlistMediaRow | null;
};

export type WishlistView = WishlistRow & {
  items: WishlistItemView[];
};
