import type { orderEvents, orderItems, orders } from "@ecommerce-platform/db/schema";

export type OrderRow = typeof orders.$inferSelect;
export type OrderItemRow = typeof orderItems.$inferSelect;
export type OrderEventRow = typeof orderEvents.$inferSelect;

export type OrderView = OrderRow & {
  items: OrderItemRow[];
  events: OrderEventRow[];
};

export type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "fulfilled"
  | "cancelled"
  | "refunded";

export type PaymentStatus =
  | "unpaid"
  | "authorized"
  | "paid"
  | "failed"
  | "refunded"
  | "partially_refunded";

export type FulfillmentStatus = "unfulfilled" | "partially_fulfilled" | "fulfilled" | "cancelled";
