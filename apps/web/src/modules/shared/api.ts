import { env } from "@ecommerce-platform/env/web";

export const API_BASE = env.VITE_SERVER_URL;

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly statusText: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type QueryValue = string | number | boolean | null | undefined;
type JsonBody = Record<string, unknown> | unknown[];

export function isNotFoundError(error: unknown) {
  return error instanceof ApiError && error.status === 404;
}

export async function apiGet<T>(
  path: string,
  query?: Record<string, QueryValue>,
): Promise<T> {
  const url = new URL(path, API_BASE);

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const response = await fetch(url, { credentials: "include" });

  if (!response.ok) {
    throw new ApiError(
      await responseMessage(response),
      response.status,
      response.statusText,
    );
  }

  return response.json() as Promise<T>;
}

export async function apiPost<T>(path: string, body?: JsonBody): Promise<T> {
  return apiJsonRequest<T>("POST", path, body);
}

export async function apiPatch<T>(path: string, body?: JsonBody): Promise<T> {
  return apiJsonRequest<T>("PATCH", path, body);
}

export async function apiDelete<T>(path: string): Promise<T> {
  return apiJsonRequest<T>("DELETE", path);
}

async function apiJsonRequest<T>(
  method: "POST" | "PATCH" | "DELETE",
  path: string,
  body?: JsonBody,
): Promise<T> {
  const url = new URL(path, API_BASE);
  const response = await fetch(url, {
    method,
    credentials: "include",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    throw new ApiError(
      await responseMessage(response),
      response.status,
      response.statusText,
    );
  }

  return response.json() as Promise<T>;
}

async function responseMessage(response: Response) {
  try {
    const body = (await response.json()) as { error?: { message?: string } };
    return body.error?.message ?? `API error: ${response.status} ${response.statusText}`;
  } catch {
    return `API error: ${response.status} ${response.statusText}`;
  }
}
