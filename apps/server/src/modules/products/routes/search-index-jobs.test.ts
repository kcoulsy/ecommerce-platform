import { beforeEach, describe, expect, test } from "bun:test";
import { app, resetTestDatabase } from "../../../test/setup";
import { adminHeaders, json, jsonRequest } from "../../../test/http";

beforeEach(resetTestDatabase);

describe("search index job routes", () => {
  test("creates and reads manual search index jobs", async () => {
    const job = await jsonRequest("POST", "/v1/admin/search-index-jobs", {
      jobType: "full_reindex",
    });
    expect(job.status).toBe(201);
    const jobBody = await json<{ data: { id: string; jobType: string; status: string } }>(job);
    expect(jobBody.data).toMatchObject({ jobType: "full_reindex", status: "pending" });

    const detail = await app.request(`/v1/admin/search-index-jobs/${jobBody.data.id}`, {
      headers: adminHeaders,
    });
    expect(detail.status).toBe(200);
    expect(await json(detail)).toMatchObject({ data: { id: jobBody.data.id } });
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
