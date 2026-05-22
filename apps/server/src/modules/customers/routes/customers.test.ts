import { user } from "@ecommerce-platform/db/schema";
import { beforeEach, describe, expect, test } from "bun:test";
import { app, db, resetTestDatabase } from "../../../test/setup";
import { adminHeaders, customerHeaders, json, jsonRequest } from "../../../test/http";

beforeEach(resetTestDatabase);

async function createSecondCustomerUser() {
  await db.insert(user).values({
    id: "second-customer-user",
    name: "Second Customer",
    email: "second@example.com",
    emailVerified: true,
    role: "customer",
  });
}

async function createAdminCustomer(input: Record<string, unknown> = {}) {
  const response = await jsonRequest("POST", "/v1/admin/customers", {
    userId: "customer-user",
    ...input,
  });
  expect(response.status).toBe(201);

  return json<{ data: { id: string; userId: string } }>(response);
}

async function createAddress(
  customerId: string,
  input: Record<string, unknown> = {
    fullName: "Customer User",
    line1: "1 Main Street",
    city: "London",
    countryCode: "GB",
  },
) {
  const response = await jsonRequest("POST", `/v1/admin/customers/${customerId}/addresses`, input);
  expect(response.status).toBe(201);

  return json<{ data: { id: string; isDefaultShipping: boolean; countryCode: string } }>(response);
}

describe("customer self-service routes", () => {
  test("lazily creates and updates the current customer profile", async () => {
    const anonymous = await app.request("/v1/me");
    expect(anonymous.status).toBe(401);

    const profile = await app.request("/v1/me", { headers: customerHeaders });
    expect(profile.status).toBe(200);
    expect(await json(profile)).toMatchObject({
      data: {
        userId: "customer-user",
        user: { id: "customer-user", email: "customer@example.com" },
        phone: null,
        status: "active",
        preferences: {
          acceptsMarketingEmail: false,
          acceptsMarketingSms: false,
          marketingConsentAt: null,
          marketingConsentSource: null,
        },
        addresses: [],
      },
    });

    const updated = await jsonRequest(
      "PATCH",
      "/v1/me",
      {
        phone: "+441234567890",
        acceptsMarketingEmail: true,
        marketingConsentSource: "checkout",
      },
      customerHeaders,
    );
    expect(updated.status).toBe(200);
    expect(await json(updated)).toMatchObject({
      data: {
        phone: "+441234567890",
        status: "active",
        preferences: {
          acceptsMarketingEmail: true,
          acceptsMarketingSms: false,
          marketingConsentSource: "checkout",
        },
      },
    });
  });

  test("manages current customer addresses and keeps defaults exclusive", async () => {
    const first = await jsonRequest(
      "POST",
      "/v1/me/addresses",
      {
        fullName: "Customer User",
        line1: "1 Main Street",
        city: "London",
        countryCode: "gb",
        isDefaultShipping: true,
      },
      customerHeaders,
    );
    expect(first.status).toBe(201);
    const firstBody = await json<{ data: { id: string; countryCode: string } }>(first);
    expect(firstBody.data.countryCode).toBe("GB");

    const second = await jsonRequest(
      "POST",
      "/v1/me/addresses",
      {
        fullName: "Customer User",
        line1: "2 Main Street",
        city: "London",
        countryCode: "GB",
        isDefaultShipping: true,
      },
      customerHeaders,
    );
    expect(second.status).toBe(201);
    const secondBody = await json<{ data: { id: string } }>(second);

    const list = await app.request("/v1/me/addresses", { headers: customerHeaders });
    expect(list.status).toBe(200);
    expect(await json(list)).toMatchObject({
      data: [
        { id: firstBody.data.id, isDefaultShipping: false },
        { id: secondBody.data.id, isDefaultShipping: true },
      ],
    });

    const updated = await jsonRequest(
      "PATCH",
      `/v1/me/addresses/${firstBody.data.id}`,
      { city: "Manchester", isDefaultBilling: true },
      customerHeaders,
    );
    expect(updated.status).toBe(200);
    expect(await json(updated)).toMatchObject({
      data: { id: firstBody.data.id, city: "Manchester", isDefaultBilling: true },
    });

    const deleted = await app.request(`/v1/me/addresses/${firstBody.data.id}`, {
      method: "DELETE",
      headers: customerHeaders,
    });
    expect(deleted.status).toBe(200);
  });

  test("does not allow customers to modify another customer's address", async () => {
    await createSecondCustomerUser();

    const owner = await createAdminCustomer({ userId: "second-customer-user" });
    const address = await createAddress(owner.data.id);

    const blocked = await jsonRequest(
      "PATCH",
      `/v1/me/addresses/${address.data.id}`,
      { city: "Leeds" },
      customerHeaders,
    );
    expect(blocked.status).toBe(404);
    expect(await json(blocked)).toMatchObject({
      error: { code: "CUSTOMER_ADDRESS_NOT_FOUND" },
    });
  });
});

describe("admin customer routes", () => {
  test("protects admin routes and validates requests", async () => {
    const anonymous = await app.request("/v1/admin/customers");
    expect(anonymous.status).toBe(401);

    const customer = await app.request("/v1/admin/customers", { headers: customerHeaders });
    expect(customer.status).toBe(403);

    const invalid = await jsonRequest("POST", "/v1/admin/customers", {
      userId: "customer-user",
      status: "not-valid",
    });
    expect(invalid.status).toBe(422);
    expect(await json(invalid)).toMatchObject({
      error: { code: "VALIDATION_ERROR" },
    });
  });

  test("creates, lists, reads, and updates customers", async () => {
    const created = await createAdminCustomer({
      phone: "+15551234567",
      acceptsMarketingEmail: true,
      marketingConsentSource: "admin",
    });

    const duplicate = await jsonRequest("POST", "/v1/admin/customers", {
      userId: "customer-user",
    });
    expect(duplicate.status).toBe(409);
    expect(await json(duplicate)).toMatchObject({
      error: { code: "CUSTOMER_USER_CONFLICT" },
    });

    const list = await app.request("/v1/admin/customers?marketingOptIn=true&search=customer", {
      headers: adminHeaders,
    });
    expect(list.status).toBe(200);
    expect(await json(list)).toMatchObject({
      data: [{ id: created.data.id, user: { email: "customer@example.com" } }],
      pageInfo: { hasNextPage: false },
    });

    const detail = await app.request(`/v1/admin/customers/${created.data.id}`, {
      headers: adminHeaders,
    });
    expect(detail.status).toBe(200);
    expect(await json(detail)).toMatchObject({
      data: {
        id: created.data.id,
        phone: "+15551234567",
        preferences: {
          acceptsMarketingEmail: true,
          marketingConsentSource: "admin",
        },
      },
    });

    const updated = await jsonRequest("PATCH", `/v1/admin/customers/${created.data.id}`, {
      phone: null,
      status: "disabled",
      acceptsMarketingSms: true,
    });
    expect(updated.status).toBe(200);
    expect(await json(updated)).toMatchObject({
      data: {
        id: created.data.id,
        phone: null,
        status: "disabled",
        preferences: { acceptsMarketingSms: true },
      },
    });
  });

  test("manages customer addresses through admin routes", async () => {
    const created = await createAdminCustomer();
    const address = await createAddress(created.data.id, {
      fullName: "Customer User",
      line1: "1 Main Street",
      city: "London",
      countryCode: "GB",
      isDefaultBilling: true,
    });

    const list = await app.request(`/v1/admin/customers/${created.data.id}/addresses`, {
      headers: adminHeaders,
    });
    expect(list.status).toBe(200);
    expect(await json(list)).toMatchObject({
      data: [{ id: address.data.id, isDefaultBilling: true }],
    });

    const update = await jsonRequest(
      "PATCH",
      `/v1/admin/customers/${created.data.id}/addresses/${address.data.id}`,
      { company: "Acme" },
    );
    expect(update.status).toBe(200);
    expect(await json(update)).toMatchObject({
      data: { id: address.data.id, company: "Acme" },
    });

    const deleted = await app.request(
      `/v1/admin/customers/${created.data.id}/addresses/${address.data.id}`,
      { method: "DELETE", headers: adminHeaders },
    );
    expect(deleted.status).toBe(200);
  });
});
