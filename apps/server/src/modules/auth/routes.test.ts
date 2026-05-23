import { beforeEach, describe, expect, test } from "bun:test";
import { adminHeaders, anonymousJsonHeaders, customerHeaders, json } from "../../test/http";
import { app, resetTestDatabase } from "../../test/setup";

beforeEach(resetTestDatabase);

describe("auth routes", () => {
  test("mounts the Better Auth handler", async () => {
    const response = await app.request("/api/auth/get-session");

    expect(response.status).not.toBe(404);
  });

  test("returns the current safe user", async () => {
    const response = await app.request("/v1/auth/me", {
      headers: customerHeaders,
    });

    expect(response.status).toBe(200);
    expect(await json<Record<string, unknown>>(response)).toEqual({
      data: {
        id: "customer-user",
        name: "Customer User",
        email: "customer@example.com",
        role: "customer",
      },
    });
  });

  test("rejects anonymous users", async () => {
    const response = await app.request("/v1/auth/me", {
      headers: anonymousJsonHeaders,
    });

    expect(response.status).toBe(401);
    expect(await json(response)).toMatchObject({
      error: { code: "UNAUTHORIZED", message: "Authentication required" },
    });
  });

  test("rejects non-admin users from admin session context", async () => {
    const response = await app.request("/v1/auth/admin-session", {
      headers: customerHeaders,
    });

    expect(response.status).toBe(403);
    expect(await json(response)).toMatchObject({
      error: { code: "FORBIDDEN", message: "Admin access required" },
    });
  });

  test("returns admin session context", async () => {
    const response = await app.request("/v1/auth/admin-session", {
      headers: adminHeaders,
    });

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      data: {
        id: "admin-user",
        role: "admin",
      },
    });
  });
});
