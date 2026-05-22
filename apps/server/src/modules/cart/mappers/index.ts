import type { CartItemRow, CartView } from "../types";

export function mapCart(cart: CartView) {
  return {
    id: cart.id,
    userId: cart.userId,
    status: cart.status,
    currency: cart.currency,
    couponCode: cart.couponCode,
    shippingAddress: cart.shippingAddress,
    shippingMethod: cart.shippingMethod,
    subtotal: cart.subtotal,
    discountTotal: cart.discountTotal,
    shippingTotal: cart.shippingTotal,
    taxTotal: cart.taxTotal,
    total: cart.total,
    items: cart.items.map(mapCartItem),
    createdAt: cart.createdAt.toISOString(),
    updatedAt: cart.updatedAt.toISOString(),
  };
}

export function mapCartItem(item: CartItemRow) {
  return {
    id: item.id,
    cartId: item.cartId,
    variantId: item.variantId,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    currency: item.currency,
    productName: item.productName,
    productSlug: item.productSlug,
    variantSku: item.variantSku,
    variantTitle: item.variantTitle,
    imageUrl: item.imageUrl,
    lineTotal: item.quantity * item.unitPrice,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}
