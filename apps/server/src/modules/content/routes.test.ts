import { beforeEach, describe, expect, test } from "bun:test";
import { app, resetTestDatabase } from "../../test/setup";
import { adminHeaders, json, jsonRequest } from "../../test/http";

describe("content routes", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  test("uploads reusable media to local storage and lists it", async () => {
    const formData = new FormData();
    formData.set("title", "Hero Image");
    formData.set("alt", "Hero alt");
    formData.set("desktop", new File([new Uint8Array([1, 2, 3])], "hero.png", { type: "image/png" }));

    const uploadResponse = await app.request("/v1/admin/media-assets/upload", {
      method: "POST",
      headers: { "x-test-user-id": "admin-user" },
      body: formData,
    });

    expect(uploadResponse.status).toBe(201);
    const uploadBody = await json<{ data: { id: string; title: string; files: Array<{ url: string; kind: string }> } }>(
      uploadResponse,
    );
    expect(uploadBody.data.title).toBe("Hero Image");
    expect(uploadBody.data.files[0]?.kind).toBe("image");
    expect(uploadBody.data.files[0]?.url).toStartWith("http://localhost:3000/storage/media/");

    const listResponse = await app.request("/v1/admin/media-assets", { headers: adminHeaders });
    const listBody = await json<{ data: Array<{ id: string }> }>(listResponse);
    expect(listBody.data).toHaveLength(1);
    expect(listBody.data[0]?.id).toBe(uploadBody.data.id);
  });

  test("rejects unsupported upload types", async () => {
    const formData = new FormData();
    formData.set("desktop", new File(["hello"], "notes.txt", { type: "text/plain" }));

    const response = await app.request("/v1/admin/media-assets/upload", {
      method: "POST",
      headers: { "x-test-user-id": "admin-user" },
      body: formData,
    });

    expect(response.status).toBe(422);
  });

  test("creates content pages with ordered blocks and fetches published pages by slug", async () => {
    const mediaId = await uploadTestMedia();
    const createResponse = await jsonRequest("POST", "/v1/admin/content/pages", {
      title: "About",
      slug: "about",
      status: "published",
      seoTitle: "About us",
      seoDescription: "About page",
      blocks: [
        {
          type: "media",
          config: {
            mediaAssetId: mediaId,
            title: "Hero",
          },
        },
        {
          type: "media_grid",
          config: {
            mediaAssetIds: [mediaId],
          },
        },
      ],
    });

    expect(createResponse.status).toBe(201);
    const createBody = await json<{ data: { id: string; blocks: Array<{ type: string; mediaAssets: unknown[] }> } }>(
      createResponse,
    );
    expect(createBody.data.blocks.map((block) => block.type)).toEqual(["media", "media_grid"]);
    expect(createBody.data.blocks[0]?.mediaAssets).toHaveLength(1);

    const publicResponse = await app.request("/v1/content/pages/about");
    expect(publicResponse.status).toBe(200);
    const publicBody = await json<{ data: { slug: string; blocks: Array<{ mediaAssets: unknown[] }> } }>(
      publicResponse,
    );
    expect(publicBody.data.slug).toBe("about");
    expect(publicBody.data.blocks[0]?.mediaAssets).toHaveLength(1);
  });

  test("does not expose draft pages through the public endpoint", async () => {
    await jsonRequest("POST", "/v1/admin/content/pages", {
      title: "Draft",
      slug: "draft",
      status: "draft",
      blocks: [],
    });

    const response = await app.request("/v1/content/pages/draft");
    expect(response.status).toBe(404);
  });
});

async function uploadTestMedia() {
  const formData = new FormData();
  formData.set("title", "Test Media");
  formData.set("desktop", new File([new Uint8Array([1, 2, 3])], "test.png", { type: "image/png" }));

  const response = await app.request("/v1/admin/media-assets/upload", {
    method: "POST",
    headers: { "x-test-user-id": "admin-user" },
    body: formData,
  });
  const body = await json<{ data: { id: string } }>(response);
  return body.data.id;
}
