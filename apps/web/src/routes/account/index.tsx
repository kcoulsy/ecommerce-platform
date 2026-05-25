import { createFileRoute } from "@tanstack/react-router";

import { AccountProfilePage } from "@/modules/account";

export const Route = createFileRoute("/account/")({
  component: AccountProfilePage,
});
