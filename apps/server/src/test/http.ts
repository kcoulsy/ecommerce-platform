import { app } from "./setup";

export const adminHeaders = {
  "content-type": "application/json",
  "x-test-user-id": "admin-user",
};

export const anonymousJsonHeaders = {
  "content-type": "application/json",
};

export const customerHeaders = {
  "content-type": "application/json",
  "x-test-user-id": "customer-user",
};

export type JsonBody = Record<string, unknown> | unknown[];
export type TestHeaders = Record<string, string>;

export function jsonRequest(
  method: string,
  path: string,
  body: JsonBody,
  headers: TestHeaders = adminHeaders,
) {
  return app.request(path, {
    method,
    headers,
    body: JSON.stringify(body),
  });
}

export async function json<T = unknown>(response: Response) {
  return (await response.json()) as T;
}
