import { marketingContacts, user } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, test } from "bun:test";
import { app, db, resetTestDatabase } from "../../test/setup";
import { adminHeaders, anonymousJsonHeaders, customerHeaders, json, jsonRequest } from "../../test/http";

beforeEach(resetTestDatabase);

describe("newsletter routes", () => {
  test("subscribes anonymous visitors and keeps repeated signups idempotent", async () => {
    const first = await jsonRequest(
      "POST",
      "/v1/newsletter/subscribe",
      { email: " News@Example.com " },
      anonymousJsonHeaders,
    );
    expect(first.status).toBe(200);
    expect(await json(first)).toMatchObject({ data: { ok: true } });

    const second = await jsonRequest(
      "POST",
      "/v1/newsletter/subscribe",
      { email: "news@example.com" },
      anonymousJsonHeaders,
    );
    expect(second.status).toBe(200);

    const rows = await db
      .select()
      .from(marketingContacts)
      .where(eq(marketingContacts.normalizedEmail, "news@example.com"));

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      email: "news@example.com",
      normalizedEmail: "news@example.com",
      acceptsMarketingEmail: true,
      marketingConsentSource: "footer",
    });
    expect(rows[0]?.marketingConsentAt).toBeInstanceOf(Date);
  });

  test("validates newsletter email input", async () => {
    const response = await jsonRequest(
      "POST",
      "/v1/newsletter/subscribe",
      { email: "not-an-email" },
      anonymousJsonHeaders,
    );

    expect(response.status).toBe(422);
    expect(await json(response)).toMatchObject({
      error: { code: "VALIDATION_ERROR" },
    });
  });

  test("links an existing subscriber when their account creates a customer profile", async () => {
    const subscribed = await jsonRequest(
      "POST",
      "/v1/newsletter/subscribe",
      { email: "future@example.com" },
      anonymousJsonHeaders,
    );
    expect(subscribed.status).toBe(200);

    await db.insert(user).values({
      id: "future-user",
      name: "Future Customer",
      email: "future@example.com",
      emailVerified: true,
      role: "customer",
    });

    const profile = await app.request("/v1/me", {
      headers: {
        "content-type": "application/json",
        "x-test-user-id": "future-user",
      },
    });
    expect(profile.status).toBe(200);
    expect(await json(profile)).toMatchObject({
      data: {
        userId: "future-user",
        preferences: {
          acceptsMarketingEmail: true,
          marketingConsentSource: "footer",
        },
      },
    });

    const [contact] = await db
      .select()
      .from(marketingContacts)
      .where(eq(marketingContacts.normalizedEmail, "future@example.com"))
      .limit(1);
    expect(contact?.userId).toBe("future-user");
  });
});

describe("admin CRM routes", () => {
  test("lists customers and subscriber contacts with filters", async () => {
    const customer = await jsonRequest("POST", "/v1/admin/customers", {
      userId: "customer-user",
      acceptsMarketingEmail: true,
      marketingConsentSource: "admin",
    });
    expect(customer.status).toBe(201);

    const subscriber = await jsonRequest(
      "POST",
      "/v1/newsletter/subscribe",
      { email: "subscriber@example.com" },
      anonymousJsonHeaders,
    );
    expect(subscriber.status).toBe(200);

    const allContacts = await app.request("/v1/admin/crm/contacts?marketingOptIn=true", {
      headers: adminHeaders,
    });
    expect(allContacts.status).toBe(200);
    expect(await json(allContacts)).toMatchObject({
      data: expect.arrayContaining([
        expect.objectContaining({ type: "customer", email: "customer@example.com" }),
        expect.objectContaining({ type: "subscriber", email: "subscriber@example.com" }),
      ]),
      pageInfo: { hasNextPage: false },
    });

    const subscribers = await app.request("/v1/admin/crm/contacts?type=subscriber&search=subscriber", {
      headers: adminHeaders,
    });
    expect(subscribers.status).toBe(200);
    const subscriberBody = await json<{ data: Array<{ type: string; email: string; preferences: { acceptsMarketingEmail: boolean } }> }>(
      subscribers,
    );
    expect(subscriberBody.data).toHaveLength(1);
    expect(subscriberBody.data[0]).toMatchObject({
      type: "subscriber",
      email: "subscriber@example.com",
      preferences: { acceptsMarketingEmail: true },
    });
  });

  test("protects admin CRM routes", async () => {
    const anonymous = await app.request("/v1/admin/crm/contacts");
    expect(anonymous.status).toBe(401);

    const customer = await app.request("/v1/admin/crm/contacts", { headers: customerHeaders });
    expect(customer.status).toBe(403);
  });
});
