import { createFileRoute } from "@tanstack/react-router";

import { AccountOrdersPage, requireCustomerSession } from "@/modules/account";

export const Route = createFileRoute("/account/orders")({
  beforeLoad: async ({ location }) => requireCustomerSession(location),
  component: RouteComponent,
});

function RouteComponent() {
  return <AccountOrdersPage />;
}
