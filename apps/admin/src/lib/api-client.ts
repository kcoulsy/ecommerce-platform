import { env } from "@ecommerce-platform/env/web";
import { hc } from "hono/client";
import type { AppType } from "server";

export const API_BASE = env.VITE_SERVER_URL;

export const apiClient = hc<AppType>(API_BASE, {
  init: {
    credentials: "include",
  },
});

export type ApiClient = typeof apiClient;

export async function apiGet(path: string, query?: Record<string, string | undefined>) {
  const url = new URL(path, API_BASE);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, value);
    }
  }
  const res = await fetch(url.toString(), { credentials: "include" });
  if (!res.ok) throw new Error(`API error: ${res.status} ${res.statusText}`);
  return res.json();
}

export async function apiPost(path: string, body: unknown) {
  const res = await fetch(new URL(path, API_BASE).toString(), {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API error: ${res.status} ${res.statusText}`);
  return res.json();
}

export async function apiPatch(path: string, body: unknown) {
  const res = await fetch(new URL(path, API_BASE).toString(), {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API error: ${res.status} ${res.statusText}`);
  return res.json();
}

export async function apiDelete(path: string) {
  const res = await fetch(new URL(path, API_BASE).toString(), {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) throw new Error(`API error: ${res.status} ${res.statusText}`);
  return res.json();
}
