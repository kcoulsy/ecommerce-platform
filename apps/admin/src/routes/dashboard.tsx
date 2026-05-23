import { createFileRoute, redirect } from "@tanstack/react-router";

import { authClient } from "@/lib/auth-client";
import { getAdminSession } from "@/lib/server-auth";

export const Route = createFileRoute("/dashboard")({
  component: RouteComponent,
  errorComponent: AdminAccessError,
  beforeLoad: async () => {
    const session = await authClient.getSession();
    if (!session.data) {
      redirect({
        to: "/login",
        throw: true,
      });
    }

    const adminSession = await getAdminSession();

    if (adminSession.status === 401) {
      redirect({
        to: "/login",
        throw: true,
      });
    }

    if (adminSession.status === 403) {
      throw new Error("Admin access required");
    }

    return { session, adminUser: adminSession.user };
  },
});

function RouteComponent() {
  const { session } = Route.useRouteContext();

  return (
    <div>
      <h1>Dashboard</h1>
      <p>Welcome {session.data?.user.name}</p>
    </div>
  );
}

function AdminAccessError() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Admin access required</h1>
      <p className="mt-2 text-muted-foreground">
        Your account is signed in, but it does not have access to the admin area.
      </p>
    </main>
  );
}
