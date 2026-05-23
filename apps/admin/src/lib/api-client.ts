import { env } from "@ecommerce-platform/env/web";
import { hc } from "hono/client";
import type { AppType } from "server";

export const apiClient = hc<AppType>(env.VITE_SERVER_URL, {
  fetch: (input: RequestInfo | URL, init?: RequestInit) =>
    fetch(input, {
      ...init,
      credentials: "include",
    }),
});

export type ApiClient = typeof apiClient;
