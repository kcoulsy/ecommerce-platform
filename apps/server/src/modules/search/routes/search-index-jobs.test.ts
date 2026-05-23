import { beforeEach, describe, expect, test } from "bun:test";
import { app, db, resetTestDatabase, schema } from "../../../test/setup";
import { adminHeaders, json, jsonRequest } from "../../../test/http";

beforeEach(resetTestDatabase);

describe("search index job routes", () => {
  test("creates, lists, and reads manual search index jobs", async () => {
    const job = await jsonRequest("POST", "/v1/admin/search-index-jobs", {
      jobType: "full_reindex",
    });
    expect(job.status).toBe(201);
    const jobBody = await json<{ data: { id: string; jobType: string; status: string } }>(job);
    expect(jobBody.data).toMatchObject({ jobType: "full_reindex", status: "pending" });

    const list = await app.request("/v1/admin/search-index-jobs?status=pending", {
      headers: adminHeaders,
    });
    expect(list.status).toBe(200);
    expect(await json(list)).toMatchObject({
      data: [{ id: jobBody.data.id }],
      pageInfo: { nextCursor: null, hasNextPage: false },
    });

    const detail = await app.request(`/v1/admin/search-index-jobs/${jobBody.data.id}`, {
      headers: adminHeaders,
    });
    expect(detail.status).toBe(200);
    expect(await json(detail)).toMatchObject({ data: { id: jobBody.data.id } });
  });

  test("creates a full reindex job from the action endpoint", async () => {
    const response = await app.request("/v1/admin/search-index-jobs/full-reindex", {
      method: "POST",
      headers: adminHeaders,
    });

    expect(response.status).toBe(201);
    expect(await json(response)).toMatchObject({
      data: { jobType: "full_reindex", status: "pending" },
    });
  });

  test("retries failed jobs", async () => {
    await db.insert(schema.searchIndexJobs).values({
      id: "sij_failed",
      jobType: "variant_reindex",
      relatedVariantId: "var_123",
      status: "failed",
      attemptCount: 2,
      errorMessage: "Algolia request failed",
    });

    const response = await app.request("/v1/admin/search-index-jobs/sij_failed/retry", {
      method: "POST",
      headers: adminHeaders,
    });

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      data: {
        id: "sij_failed",
        status: "pending",
        attemptCount: 2,
        errorMessage: null,
      },
    });
  });

  test("validates job types and reports missing jobs", async () => {
    const invalid = await jsonRequest("POST", "/v1/admin/search-index-jobs", {
      jobType: "bad_job",
    });
    expect(invalid.status).toBe(422);

    const missing = await app.request("/v1/admin/search-index-jobs/sij_missing", {
      headers: adminHeaders,
    });
    expect(missing.status).toBe(404);
    expect(await json(missing)).toMatchObject({
      error: { code: "SEARCH_INDEX_JOB_NOT_FOUND", message: "Search index job not found" },
    });
  });
});
