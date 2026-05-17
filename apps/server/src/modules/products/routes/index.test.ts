import { beforeEach, describe, expect, test } from "bun:test";
import { anonymousJsonHeaders, customerHeaders, json, jsonRequest } from "../../../test/http";
import { resetTestDatabase } from "../../../test/setup";

beforeEach(resetTestDatabase);

describe("product route auth", () => {
  test("protects admin routes from anonymous and non-admin users", async () => {
    const payload = { name: "Classic Tee", slug: "classic-tee", status: "active" };

    const anonymous = await jsonRequest(
      "POST",
      "/v1/admin/products",
      payload,
      anonymousJsonHeaders,
    );
    expect(anonymous.status).toBe(401);
    expect(await json(anonymous)).toMatchObject({
      error: { code: "UNAUTHORIZED", message: "Authentication required" },
    });

    const customer = await jsonRequest("POST", "/v1/admin/products", payload, customerHeaders);
    expect(customer.status).toBe(403);
    expect(await json(customer)).toMatchObject({
      error: { code: "FORBIDDEN", message: "Admin access required" },
    });
  });
});
