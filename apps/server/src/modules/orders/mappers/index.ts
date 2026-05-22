import type { OrderEventRow, OrderItemRow, OrderView } from "../types";

export function mapOrder(order: OrderView) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    checkoutSessionId: order.checkoutSessionId,
    cartId: order.cartId,
    userId: order.userId,
    customerId: order.customerId,
    status: order.status,
    paymentStatus: order.paymentStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    currency: order.currency,
    couponCode: order.couponCode,
    shippingAddress: order.shippingAddress,
    billingAddress: order.billingAddress,
    shippingMethod: order.shippingMethod,
    subtotal: order.subtotal,
    discountTotal: order.discountTotal,
    shippingTotal: order.shippingTotal,
    taxTotal: order.taxTotal,
    total: order.total,
    paymentProvider: order.paymentProvider,
    paymentIntentId: order.paymentIntentId,
    placedAt: order.placedAt.toISOString(),
    items: order.items.map(mapOrderItem),
    events: order.events.map(mapOrderEvent),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

export function mapOrderSummary(order: OrderView) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    customerId: order.customerId,
    status: order.status,
    paymentStatus: order.paymentStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    currency: order.currency,
    total: order.total,
    itemCount: order.items.reduce((count, item) => count + item.quantity, 0),
    placedAt: order.placedAt.toISOString(),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

export function mapOrderItem(item: OrderItemRow) {
  return {
    id: item.id,
    orderId: item.orderId,
    checkoutSessionItemId: item.checkoutSessionItemId,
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
    quantityFulfilled: item.quantityFulfilled,
    quantityRefunded: item.quantityRefunded,
    createdAt: item.createdAt.toISOString(),
  };
}

export function mapOrderEvent(event: OrderEventRow) {
  return {
    id: event.id,
    orderId: event.orderId,
    type: event.type,
    actorId: event.actorId,
    metadata: event.metadata,
    createdAt: event.createdAt.toISOString(),
  };
}
