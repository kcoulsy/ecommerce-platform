import type { checkoutSessionItems, checkoutSessions } from "@ecommerce-platform/db/schema";

export type CheckoutSessionRow = typeof checkoutSessions.$inferSelect;
export type CheckoutSessionItemRow = typeof checkoutSessionItems.$inferSelect;

export type CheckoutSessionView = CheckoutSessionRow & {
  items: CheckoutSessionItemRow[];
  paymentClientSecret?: string | null;
};

export type CheckoutSessionStatus =
  | "created"
  | "shipping_selected"
  | "payment_required"
  | "payment_processing"
  | "completed"
  | "expired"
  | "failed";
