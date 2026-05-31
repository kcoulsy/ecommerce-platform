import { createFileRoute } from "@tanstack/react-router";

import { AccountDownloadsPage, requireCustomerSession } from "@/modules/account";

export const Route = createFileRoute("/account/downloads")({
  beforeLoad: async ({ location }) => requireCustomerSession(location),
  component: RouteComponent,
});

function RouteComponent() {
  return <AccountDownloadsPage />;
}
