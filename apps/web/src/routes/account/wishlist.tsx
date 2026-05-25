import { createFileRoute } from "@tanstack/react-router";

import { AccountWishlistPage, requireCustomerSession } from "@/modules/account";

export const Route = createFileRoute("/account/wishlist")({
  beforeLoad: async ({ location }) => requireCustomerSession(location),
  component: RouteComponent,
});

function RouteComponent() {
  return <AccountWishlistPage />;
}
