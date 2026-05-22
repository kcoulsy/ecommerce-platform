import type { FulfillmentItemRow, FulfillmentView } from "../types";

export function mapFulfillment(fulfillment: FulfillmentView) {
  return {
    id: fulfillment.id,
    orderId: fulfillment.orderId,
    status: fulfillment.status,
    carrier: fulfillment.carrier,
    trackingNumber: fulfillment.trackingNumber,
    trackingUrl: fulfillment.trackingUrl,
    shippedAt: fulfillment.shippedAt.toISOString(),
    cancelledAt: fulfillment.cancelledAt?.toISOString() ?? null,
    items: fulfillment.items.map(mapFulfillmentItem),
    createdAt: fulfillment.createdAt.toISOString(),
    updatedAt: fulfillment.updatedAt.toISOString(),
  };
}

export function mapFulfillmentItem(item: FulfillmentItemRow) {
  return {
    id: item.id,
    fulfillmentId: item.fulfillmentId,
    orderItemId: item.orderItemId,
    quantity: item.quantity,
    createdAt: item.createdAt.toISOString(),
  };
}
