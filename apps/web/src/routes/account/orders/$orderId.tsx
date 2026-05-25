import { createFileRoute } from "@tanstack/react-router";

import { AccountOrderDetailPage, requireCustomerSession } from "@/modules/account";

export const Route = createFileRoute("/account/orders/$orderId")({
  beforeLoad: async ({ location }) => requireCustomerSession(location),
  component: RouteComponent,
});

function RouteComponent() {
  const { orderId } = Route.useParams();

  return <AccountOrderDetailPage orderId={orderId} />;
}
