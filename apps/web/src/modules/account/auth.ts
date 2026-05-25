import { redirect } from "@tanstack/react-router";

import { authClient } from "@/lib/auth-client";

type ProtectedLocation = {
  pathname: string;
  searchStr?: string;
};

export async function requireCustomerSession(location: ProtectedLocation) {
  const session = await authClient.getSession().catch(() => ({ data: null }));

  if (!session.data) {
    throw redirect({
      to: "/login",
      search: {
        redirect: `${location.pathname}${location.searchStr ?? ""}`,
      },
    });
  }

  return { session };
}

export function safeRedirectPath(value: string | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/account";
  }

  return value;
}
