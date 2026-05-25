import { createFileRoute } from "@tanstack/react-router";

import { AccountSettingsPage, requireCustomerSession } from "@/modules/account";

export const Route = createFileRoute("/account/settings")({
  beforeLoad: async ({ location }) => requireCustomerSession(location),
  component: RouteComponent,
});

function RouteComponent() {
  return <AccountSettingsPage />;
}
