import type { CheckoutSessionItemRow, CheckoutSessionView } from "../types";

export function mapCheckoutSession(session: CheckoutSessionView) {
  return {
    id: session.id,
    cartId: session.cartId,
    userId: session.userId,
    status: session.status,
    currency: session.currency,
    couponCode: session.couponCode,
    shippingAddress: session.shippingAddress,
    shippingMethod: session.shippingMethod,
    subtotal: session.subtotal,
    discountTotal: session.discountTotal,
    shippingTotal: session.shippingTotal,
    taxTotal: session.taxTotal,
    total: session.total,
    paymentProvider: session.paymentProvider,
    paymentIntentId: session.paymentIntentId,
    paymentClientSecret: session.paymentClientSecret ?? null,
    expiresAt: session.expiresAt.toISOString(),
    items: session.items.map(mapCheckoutSessionItem),
    createdAt: session.createdAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
  };
}

export function mapCheckoutSessionItem(item: CheckoutSessionItemRow) {
  return {
    id: item.id,
    checkoutSessionId: item.checkoutSessionId,
    cartItemId: item.cartItemId,
    variantId: item.variantId,
    reservationId: item.reservationId,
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
  };
}
