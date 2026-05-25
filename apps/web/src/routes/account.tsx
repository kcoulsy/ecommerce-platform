import { Outlet, createFileRoute } from "@tanstack/react-router";

import { AccountShell, requireCustomerSession } from "@/modules/account";

export const Route = createFileRoute("/account")({
  beforeLoad: async ({ location }) => requireCustomerSession(location),
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <AccountShell>
      <Outlet />
    </AccountShell>
  );
}
