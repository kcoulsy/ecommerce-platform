import type { paymentAttempts, paymentEvents } from "@ecommerce-platform/db/schema";

export type PaymentAttemptRow = typeof paymentAttempts.$inferSelect;
export type PaymentEventRow = typeof paymentEvents.$inferSelect;

export type PaymentIntentResult = {
  provider: "stripe";
  id: string;
  clientSecret: string | null;
  status: string;
};
