import { createFileRoute } from "@tanstack/react-router";

import { CheckoutStartPage } from "@/modules/checkout/components/checkout-start-page";

export const Route = createFileRoute("/checkout/")({
  component: CheckoutStartPage,
});
