import type { cartItems, carts } from "@ecommerce-platform/db/schema";

export type CartRow = typeof carts.$inferSelect;
export type CartItemRow = typeof cartItems.$inferSelect;

export type ShippingAddress = NonNullable<CartRow["shippingAddress"]>;
export type ShippingMethod = NonNullable<CartRow["shippingMethod"]>;

export type CartView = CartRow & {
  items: CartItemRow[];
};

export type CartIdentity = {
  cartId?: string | null;
  userId?: string | null;
};
