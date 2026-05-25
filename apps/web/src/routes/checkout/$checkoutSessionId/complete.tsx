import { createFileRoute } from "@tanstack/react-router";

import { CheckoutCompletePage } from "@/modules/checkout/components/checkout-complete-page";

export const Route = createFileRoute("/checkout/$checkoutSessionId/complete")({
  component: RouteComponent,
});

function RouteComponent() {
  const { checkoutSessionId } = Route.useParams();

  return <CheckoutCompletePage checkoutSessionId={checkoutSessionId} />;
}
