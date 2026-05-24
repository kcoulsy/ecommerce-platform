import { beforeEach, describe, expect, test } from "bun:test";
import { app, resetTestDatabase } from "../../../test/setup";
import { adminHeaders, customerHeaders, json, jsonRequest } from "../../../test/http";

beforeEach(resetTestDatabase);

describe("banner routes", () => {
  test("returns active storefront banners and hides inactive banners", async () => {
    const empty = await app.request("/v1/banners");
    expect(empty.status).toBe(200);
    expect(await json(empty)).toMatchObject({ data: [] });

    const active = await createBanner({
      title: "Free shipping",
      message: "Free shipping over $50",
      ctaLabel: "Shop now",
      ctaHref: "/collections/sale",
    });

    await createBanner({
      title: "Internal draft",
      message: "Do not show",
      active: false,
    });

    const list = await app.request("/v1/banners");
    expect(list.status).toBe(200);
    expect(await json(list)).toMatchObject({
      data: [
        {
          id: active.data.id,
          blockKey: "top_site",
          title: "Free shipping",
          message: "Free shipping over $50",
          ctaLabel: "Shop now",
          ctaHref: "/collections/sale",
        },
      ],
    });
  });

  test("applies banner schedule windows", async () => {
    await createBanner({
      title: "Past",
      message: "Expired",
      startsAt: "2020-01-01T00:00:00.000Z",
      endsAt: "2020-01-02T00:00:00.000Z",
    });
    const current = await createBanner({
      title: "Current",
      message: "Live now",
      startsAt: "2021-01-01T00:00:00.000Z",
      endsAt: "2098-01-01T00:00:00.000Z",
    });
    await createBanner({
      title: "Future",
      message: "Not yet",
      startsAt: "2099-01-02T00:00:00.000Z",
      endsAt: "2099-01-03T00:00:00.000Z",
    });

    const list = await app.request("/v1/banners");
    expect(list.status).toBe(200);
    expect(await json(list)).toMatchObject({ data: [{ id: current.data.id, title: "Current" }] });
  });

  test("protects admin banner routes", async () => {
    const anonymous = await app.request("/v1/admin/banners");
    expect(anonymous.status).toBe(401);

    const customer = await app.request("/v1/admin/banners", {
      headers: customerHeaders,
    });
    expect(customer.status).toBe(403);

    const admin = await app.request("/v1/admin/banners", {
      headers: adminHeaders,
    });
    expect(admin.status).toBe(200);
  });

  test("creates, lists, reads, updates, filters, and deletes banners", async () => {
    const created = await createBanner({
      title: "Launch sale",
      message: "Save this week",
      ctaHref: "https://example.com/sale",
    });

    const adminList = await app.request("/v1/admin/banners?blockKey=top_site&active=true", {
      headers: adminHeaders,
    });
    expect(adminList.status).toBe(200);
    expect(await json(adminList)).toMatchObject({
      data: [{ id: created.data.id, title: "Launch sale", active: true }],
    });

    const detail = await app.request(`/v1/admin/banners/${created.data.id}`, {
      headers: adminHeaders,
    });
    expect(detail.status).toBe(200);
    expect(await json(detail)).toMatchObject({ data: { id: created.data.id } });

    const update = await jsonRequest("PATCH", `/v1/admin/banners/${created.data.id}`, {
      title: "Updated sale",
      startsAt: "2020-01-01T00:00:00.000Z",
      endsAt: "2099-01-01T00:00:00.000Z",
    });
    expect(update.status).toBe(200);
    expect(await json(update)).toMatchObject({
      data: { id: created.data.id, title: "Updated sale" },
    });

    const deleted = await app.request(`/v1/admin/banners/${created.data.id}`, {
      method: "DELETE",
      headers: adminHeaders,
    });
    expect(deleted.status).toBe(200);
    expect(await json(deleted)).toMatchObject({ data: { id: created.data.id } });

    const missing = await app.request(`/v1/admin/banners/${created.data.id}`, {
      headers: adminHeaders,
    });
    expect(missing.status).toBe(404);
  });

  test("validates banner payloads", async () => {
    const badBlock = await jsonRequest("POST", "/v1/admin/banners", {
      blockKey: "footer",
      title: "Footer",
      message: "Nope",
    });
    expect(badBlock.status).toBe(422);

    const badHref = await jsonRequest("POST", "/v1/admin/banners", {
      blockKey: "top_site",
      title: "Bad CTA",
      message: "Nope",
      ctaHref: "not-a-url",
    });
    expect(badHref.status).toBe(422);

    const badDate = await jsonRequest("POST", "/v1/admin/banners", {
      blockKey: "top_site",
      title: "Bad date",
      message: "Nope",
      startsAt: "not-a-date",
    });
    expect(badDate.status).toBe(422);

    const reversedSchedule = await jsonRequest("POST", "/v1/admin/banners", {
      blockKey: "top_site",
      title: "Bad schedule",
      message: "Nope",
      startsAt: "2026-01-02T00:00:00.000Z",
      endsAt: "2026-01-01T00:00:00.000Z",
    });
    expect(reversedSchedule.status).toBe(422);
  });

  test("rejects overlapping active banners and allows inactive overlaps", async () => {
    await createBanner({
      title: "Primary",
      message: "Live",
      startsAt: "2026-01-01T00:00:00.000Z",
      endsAt: "2026-01-10T00:00:00.000Z",
    });

    const overlap = await jsonRequest("POST", "/v1/admin/banners", {
      blockKey: "top_site",
      title: "Overlap",
      message: "Conflict",
      startsAt: "2026-01-05T00:00:00.000Z",
      endsAt: "2026-01-11T00:00:00.000Z",
    });
    expect(overlap.status).toBe(409);
    expect(await json(overlap)).toMatchObject({
      error: {
        code: "BANNER_SCHEDULE_CONFLICT",
        details: { conflictingBanner: { title: "Primary" } },
      },
    });

    const inactiveOverlap = await createBanner({
      title: "Inactive overlap",
      message: "Allowed",
      active: false,
      startsAt: "2026-01-05T00:00:00.000Z",
      endsAt: "2026-01-11T00:00:00.000Z",
    });
    expect(inactiveOverlap.data.active).toBe(false);

    const future = await createBanner({
      title: "Future",
      message: "Allowed",
      startsAt: "2026-01-11T00:00:00.000Z",
      endsAt: "2026-01-12T00:00:00.000Z",
    });

    const updateOverlap = await jsonRequest("PATCH", `/v1/admin/banners/${future.data.id}`, {
      startsAt: "2026-01-09T00:00:00.000Z",
    });
    expect(updateOverlap.status).toBe(409);
    expect(await json(updateOverlap)).toMatchObject({
      error: {
        code: "BANNER_SCHEDULE_CONFLICT",
        details: { conflictingBanner: { title: "Primary" } },
      },
    });
  });
});

type BannerInput = {
  blockKey?: "top_site";
  title: string;
  message: string;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  active?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
};

async function createBanner(input: BannerInput) {
  const response = await jsonRequest("POST", "/v1/admin/banners", {
    blockKey: input.blockKey ?? "top_site",
    title: input.title,
    message: input.message,
    ...(input.ctaLabel !== undefined ? { ctaLabel: input.ctaLabel } : {}),
    ...(input.ctaHref !== undefined ? { ctaHref: input.ctaHref } : {}),
    ...(input.active !== undefined ? { active: input.active } : {}),
    ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
    ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
  });

  expect(response.status).toBe(201);
  return json<{
    data: {
      id: string;
      active: boolean;
    };
  }>(response);
}
