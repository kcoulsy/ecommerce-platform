import type { fulfillmentItems, fulfillments } from "@ecommerce-platform/db/schema";

export type FulfillmentRow = typeof fulfillments.$inferSelect;
export type FulfillmentItemRow = typeof fulfillmentItems.$inferSelect;

export type FulfillmentView = FulfillmentRow & {
  items: FulfillmentItemRow[];
};
