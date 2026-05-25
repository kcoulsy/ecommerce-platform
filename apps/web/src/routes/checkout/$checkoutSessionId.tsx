import { createFileRoute } from "@tanstack/react-router";

import { CheckoutPage } from "@/modules/checkout/components/checkout-page";

export const Route = createFileRoute("/checkout/$checkoutSessionId")({
  component: RouteComponent,
});

function RouteComponent() {
  const { checkoutSessionId } = Route.useParams();

  return <CheckoutPage checkoutSessionId={checkoutSessionId} />;
}
