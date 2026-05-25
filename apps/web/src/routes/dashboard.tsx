import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard")({
  beforeLoad: async () => {
    throw redirect({ to: "/account" });
  },
  component: RouteComponent,
});

function RouteComponent() {
  return null;
}
