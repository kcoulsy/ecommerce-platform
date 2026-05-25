import { db } from "@ecommerce-platform/db";
import { contentBlocks, contentPages, mediaAssetFiles, mediaAssets } from "@ecommerce-platform/db/schema";
import { OpenAPIHono } from "@hono/zod-openapi";
import { and, asc, desc, eq, inArray, like, ne, or, type SQL } from "drizzle-orm";
import { conflict, notFound, validationError } from "../../lib/api-error";
import { requireAdmin } from "../../middleware/admin";
import { createMediaStorage, publicMediaUrl } from "./storage";
import {
  createContentPageSchema,
  listContentPagesQuerySchema,
  listMediaAssetsQuerySchema,
  updateContentPageSchema,
  updateMediaAssetSchema,
} from "./schemas";
import {
  createRoute,
  dataResponseSchema,
  jsonBody,
  jsonContent,
  jsonValidator,
  queryValidator,
  z,
} from "../orders/routes/helpers";
import type { ContentBlockConfig, ContentBlockType } from "@ecommerce-platform/db/schema";

type MediaAssetRow = typeof mediaAssets.$inferSelect;
type MediaAssetFileRow = typeof mediaAssetFiles.$inferSelect;
type ContentPageRow = typeof contentPages.$inferSelect;
type ContentBlockRow = typeof contentBlocks.$inferSelect;
type CreateContentPageInput = z.infer<typeof createContentPageSchema>;
type UpdateContentPageInput = z.infer<typeof updateContentPageSchema>;
type FormEntry = string | File;

const mediaAssetIdParamsSchema = z.object({
  mediaAssetId: z.string().min(1).openapi({ param: { name: "mediaAssetId", in: "path" } }),
});

const contentPageIdParamsSchema = z.object({
  pageId: z.string().min(1).openapi({ param: { name: "pageId", in: "path" } }),
});

const contentPageSlugParamsSchema = z.object({
  slug: z.string().min(1).openapi({ param: { name: "slug", in: "path" } }),
});

const listResponseSchema = z.object({ data: z.array(z.unknown()) });
const deleteResponseSchema = z.object({ id: z.string() });

export const contentRoutes = new OpenAPIHono();

contentRoutes.use("/admin/media-assets/*", requireAdmin);
contentRoutes.use("/admin/media-assets", requireAdmin);
contentRoutes.use("/admin/content/*", requireAdmin);

contentRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/media-assets",
    middleware: queryValidator(listMediaAssetsQuerySchema),
    request: { query: listMediaAssetsQuerySchema },
    responses: {
      200: {
        content: jsonContent(listResponseSchema),
        description: "List media assets",
      },
    },
  }),
  async (c) => {
    const assets = await listMediaAssets(c.req.valid("query"));
    return c.json({ data: assets }, 200);
  },
);

contentRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/media-assets/upload",
    responses: {
      201: {
        content: jsonContent(dataResponseSchema(z.unknown())),
        description: "Upload a media asset",
      },
    },
  }),
  async (c) => {
    const asset = await uploadMediaAsset(c.req.raw);
    return c.json({ data: asset }, 201);
  },
);

contentRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/media-assets/{mediaAssetId}",
    request: { params: mediaAssetIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(z.unknown())),
        description: "Get a media asset",
      },
    },
  }),
  async (c) => {
    const asset = await getMediaAsset(c.req.valid("param").mediaAssetId);
    return c.json({ data: asset }, 200);
  },
);

contentRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/media-assets/{mediaAssetId}",
    middleware: jsonValidator(updateMediaAssetSchema),
    request: {
      params: mediaAssetIdParamsSchema,
      body: jsonBody(updateMediaAssetSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(z.unknown())),
        description: "Update a media asset",
      },
    },
  }),
  async (c) => {
    const input = c.req.valid("json");
    await db
      .update(mediaAssets)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.alt !== undefined ? { alt: input.alt } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      })
      .where(eq(mediaAssets.id, c.req.valid("param").mediaAssetId));

    const asset = await getMediaAsset(c.req.valid("param").mediaAssetId);
    return c.json({ data: asset }, 200);
  },
);

contentRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/admin/media-assets/{mediaAssetId}",
    request: { params: mediaAssetIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(deleteResponseSchema)),
        description: "Delete a media asset",
      },
    },
  }),
  async (c) => {
    const id = c.req.valid("param").mediaAssetId;
    await ensureMediaAssetExists(id);
    await db.delete(mediaAssets).where(eq(mediaAssets.id, id));
    return c.json({ data: { id } }, 200);
  },
);

contentRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/content/pages",
    middleware: queryValidator(listContentPagesQuerySchema),
    request: { query: listContentPagesQuerySchema },
    responses: {
      200: {
        content: jsonContent(listResponseSchema),
        description: "List content pages",
      },
    },
  }),
  async (c) => {
    const pages = await listContentPages(c.req.valid("query"));
    return c.json({ data: pages }, 200);
  },
);

contentRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/content/pages",
    middleware: jsonValidator(createContentPageSchema),
    request: { body: jsonBody(createContentPageSchema) },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema(z.unknown())),
        description: "Create a content page",
      },
    },
  }),
  async (c) => {
    const page = await createContentPage(c.req.valid("json"));
    return c.json({ data: page }, 201);
  },
);

contentRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/content/pages/{pageId}",
    request: { params: contentPageIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(z.unknown())),
        description: "Get a content page",
      },
    },
  }),
  async (c) => {
    const page = await getContentPageById(c.req.valid("param").pageId);
    return c.json({ data: page }, 200);
  },
);

contentRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/content/pages/{pageId}",
    middleware: jsonValidator(updateContentPageSchema),
    request: {
      params: contentPageIdParamsSchema,
      body: jsonBody(updateContentPageSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(z.unknown())),
        description: "Update a content page",
      },
    },
  }),
  async (c) => {
    const page = await updateContentPage(c.req.valid("param").pageId, c.req.valid("json"));
    return c.json({ data: page }, 200);
  },
);

contentRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/admin/content/pages/{pageId}",
    request: { params: contentPageIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(deleteResponseSchema)),
        description: "Delete a content page",
      },
    },
  }),
  async (c) => {
    const id = c.req.valid("param").pageId;
    await ensureContentPageExists(id);
    await db.delete(contentPages).where(eq(contentPages.id, id));
    return c.json({ data: { id } }, 200);
  },
);

contentRoutes.openapi(
  createRoute({
    method: "get",
    path: "/content/pages/{slug}",
    request: { params: contentPageSlugParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(z.unknown())),
        description: "Get a published content page",
      },
    },
  }),
  async (c) => {
    const page = await getPublishedContentPage(c.req.valid("param").slug);
    return c.json({ data: page }, 200);
  },
);

async function uploadMediaAsset(request: Request) {
  const formData = await request.formData();
  const desktopFile = formData.get("desktop");
  const mobileFile = formData.get("mobile");

  if (!(desktopFile instanceof File)) {
    throw validationError("Desktop media file is required");
  }

  const desktop = await prepareUploadFile(desktopFile);
  const mobile = mobileFile instanceof File && mobileFile.size > 0 ? await prepareUploadFile(mobileFile) : null;

  if (mobile && mobile.kind !== desktop.kind) {
    throw validationError("Desktop and mobile media must both be images or both be videos");
  }

  const assetId = createId("med");
  const storage = createMediaStorage();
  const title = textField(formData.get("title")) || desktopFile.name;
  const alt = nullableTextField(formData.get("alt"));

  const desktopUpload = await storage.put({
    bytes: desktop.bytes,
    contentType: desktop.mimeType,
    fileName: desktop.fileName,
    prefix: `media/${assetId}/desktop`,
  });
  const mobileUpload = mobile
    ? await storage.put({
        bytes: mobile.bytes,
        contentType: mobile.mimeType,
        fileName: mobile.fileName,
        prefix: `media/${assetId}/mobile`,
      })
    : null;

  await db.insert(mediaAssets).values({
    id: assetId,
    title,
    alt,
  });

  await db.insert(mediaAssetFiles).values([
    {
      id: createId("maf"),
      mediaAssetId: assetId,
      role: "desktop",
      kind: desktop.kind,
      url: desktopUpload.url,
      storageKey: desktopUpload.key,
      mimeType: desktop.mimeType,
      byteSize: desktop.byteSize,
      width: null,
      height: null,
    },
    ...(mobile && mobileUpload
      ? [
          {
            id: createId("maf"),
            mediaAssetId: assetId,
            role: "mobile" as const,
            kind: mobile.kind,
            url: mobileUpload.url,
            storageKey: mobileUpload.key,
            mimeType: mobile.mimeType,
            byteSize: mobile.byteSize,
            width: null,
            height: null,
          },
        ]
      : []),
  ]);

  return getMediaAsset(assetId);
}

async function prepareUploadFile(file: File) {
  const kind = kindFromMimeType(file.type);
  const maxBytes = kind === "image" ? 10 * 1024 * 1024 : 100 * 1024 * 1024;

  if (file.size > maxBytes) {
    throw validationError(`${kind === "image" ? "Image" : "Video"} files must be ${maxBytes / 1024 / 1024}MB or smaller`);
  }

  return {
    bytes: new Uint8Array(await file.arrayBuffer()),
    byteSize: file.size,
    fileName: file.name,
    kind,
    mimeType: file.type,
  };
}

function kindFromMimeType(mimeType: string) {
  if (mimeType.startsWith("image/")) return "image" as const;
  if (mimeType.startsWith("video/")) return "video" as const;
  throw validationError("Only image and video uploads are supported");
}

async function listMediaAssets(options: { status?: "active" | "archived"; q?: string }) {
  const conditions: SQL[] = [];
  if (options.status) conditions.push(eq(mediaAssets.status, options.status));
  if (options.q) {
    const pattern = `%${options.q}%`;
    conditions.push(or(like(mediaAssets.title, pattern), like(mediaAssets.alt, pattern))!);
  }

  const assets = await db
    .select()
    .from(mediaAssets)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(mediaAssets.createdAt));

  return hydrateMediaAssets(assets);
}

async function getMediaAsset(id: string) {
  const [asset] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, id)).limit(1);
  if (!asset) throw notFound("MEDIA_ASSET_NOT_FOUND", "Media asset not found");
  const [hydrated] = await hydrateMediaAssets([asset]);
  if (!hydrated) throw notFound("MEDIA_ASSET_NOT_FOUND", "Media asset not found");
  return hydrated;
}

async function ensureMediaAssetExists(id: string) {
  const [asset] = await db.select({ id: mediaAssets.id }).from(mediaAssets).where(eq(mediaAssets.id, id)).limit(1);
  if (!asset) throw notFound("MEDIA_ASSET_NOT_FOUND", "Media asset not found");
}

async function hydrateMediaAssets(assets: MediaAssetRow[]) {
  const files =
    assets.length > 0
      ? await db
          .select()
          .from(mediaAssetFiles)
          .where(inArray(mediaAssetFiles.mediaAssetId, assets.map((asset) => asset.id)))
          .orderBy(asc(mediaAssetFiles.role))
      : [];
  const filesByAsset = groupBy(files, (file) => file.mediaAssetId);

  return assets.map((asset) => mapMediaAsset(asset, filesByAsset.get(asset.id) ?? []));
}

async function listContentPages(options: { status?: "draft" | "published" | "archived"; q?: string }) {
  const conditions: SQL[] = [];
  if (options.status) conditions.push(eq(contentPages.status, options.status));
  if (options.q) {
    const pattern = `%${options.q}%`;
    conditions.push(or(like(contentPages.title, pattern), like(contentPages.slug, pattern))!);
  }

  const pages = await db
    .select()
    .from(contentPages)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(contentPages.updatedAt));

  return Promise.all(pages.map((page) => getContentPageById(page.id)));
}

async function createContentPage(input: CreateContentPageInput) {
  const pageId = createId("pag");
  await ensureSlugAvailable(input.slug);

  await db.transaction(async (tx) => {
    await tx.insert(contentPages).values({
      id: pageId,
      title: input.title,
      slug: input.slug,
      status: input.status,
      seoTitle: input.seoTitle ?? null,
      seoDescription: input.seoDescription ?? null,
    });

    if (input.blocks.length > 0) {
      await tx.insert(contentBlocks).values(toBlockRows(pageId, input.blocks));
    }
  });

  return getContentPageById(pageId);
}

async function updateContentPage(id: string, input: UpdateContentPageInput) {
  await ensureContentPageExists(id);
  if (input.slug) await ensureSlugAvailable(input.slug, id);

  await db.transaction(async (tx) => {
    const pageUpdates = {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.slug !== undefined ? { slug: input.slug } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.seoTitle !== undefined ? { seoTitle: input.seoTitle } : {}),
      ...(input.seoDescription !== undefined ? { seoDescription: input.seoDescription } : {}),
    };

    if (Object.keys(pageUpdates).length > 0) {
      await tx.update(contentPages).set(pageUpdates).where(eq(contentPages.id, id));
    }

    if (input.blocks) {
      await tx.delete(contentBlocks).where(eq(contentBlocks.pageId, id));
      if (input.blocks.length > 0) {
        await tx.insert(contentBlocks).values(toBlockRows(id, input.blocks));
      }
    }
  });

  return getContentPageById(id);
}

async function getContentPageById(id: string) {
  const [page] = await db.select().from(contentPages).where(eq(contentPages.id, id)).limit(1);
  if (!page) throw notFound("CONTENT_PAGE_NOT_FOUND", "Content page not found");
  const blocks = await getBlocksForPage(page.id);
  return mapContentPage(page, blocks);
}

async function getPublishedContentPage(slug: string) {
  const [page] = await db
    .select()
    .from(contentPages)
    .where(and(eq(contentPages.slug, slug), eq(contentPages.status, "published")))
    .limit(1);
  if (!page) throw notFound("CONTENT_PAGE_NOT_FOUND", "Content page not found");
  const blocks = await getBlocksForPage(page.id);
  return mapContentPage(page, blocks);
}

async function ensureContentPageExists(id: string) {
  const [page] = await db.select({ id: contentPages.id }).from(contentPages).where(eq(contentPages.id, id)).limit(1);
  if (!page) throw notFound("CONTENT_PAGE_NOT_FOUND", "Content page not found");
}

async function ensureSlugAvailable(slug: string, exceptId?: string) {
  const conditions = [eq(contentPages.slug, slug)];
  if (exceptId) conditions.push(ne(contentPages.id, exceptId));

  const [page] = await db.select({ id: contentPages.id }).from(contentPages).where(and(...conditions)).limit(1);
  if (page) throw conflict("CONTENT_PAGE_SLUG_CONFLICT", "Content page slug is already in use");
}

async function getBlocksForPage(pageId: string) {
  const blocks = await db
    .select()
    .from(contentBlocks)
    .where(eq(contentBlocks.pageId, pageId))
    .orderBy(asc(contentBlocks.sortOrder));
  const mediaAssetIds = [...new Set(blocks.flatMap((block) => mediaIdsFromConfig(block.config)))];
  const assets =
    mediaAssetIds.length > 0
      ? await hydrateMediaAssets(
          await db.select().from(mediaAssets).where(inArray(mediaAssets.id, mediaAssetIds)),
        )
      : [];
  const assetsById = new Map(assets.map((asset) => [asset.id, asset]));

  return blocks.map((block) => ({
    ...mapContentBlock(block),
    mediaAssets: mediaIdsFromConfig(block.config)
      .map((mediaAssetId) => assetsById.get(mediaAssetId))
      .filter(Boolean),
  }));
}

function toBlockRows(pageId: string, blocks: Array<z.infer<typeof createContentPageSchema>["blocks"][number]>) {
  return blocks.map((block, index) => ({
    id: createId("blk"),
    pageId,
    type: block.type,
    sortOrder: block.sortOrder ?? index,
    config: block.config,
  }));
}

function mediaIdsFromConfig(config: ContentBlockConfig) {
  return [
    ...(config.mediaAssetId ? [config.mediaAssetId] : []),
    ...(config.mediaAssetIds ?? []),
    ...(config.slides?.map((slide) => slide.mediaAssetId) ?? []),
  ];
}

function mapContentPage(page: ContentPageRow, blocks: Awaited<ReturnType<typeof getBlocksForPage>>) {
  return {
    id: page.id,
    title: page.title,
    slug: page.slug,
    status: page.status,
    seoTitle: page.seoTitle,
    seoDescription: page.seoDescription,
    blocks,
    createdAt: page.createdAt.toISOString(),
    updatedAt: page.updatedAt.toISOString(),
  };
}

function mapContentBlock(block: ContentBlockRow) {
  return {
    id: block.id,
    pageId: block.pageId,
    type: block.type as ContentBlockType,
    sortOrder: block.sortOrder,
    config: block.config,
    createdAt: block.createdAt.toISOString(),
    updatedAt: block.updatedAt.toISOString(),
  };
}

function mapMediaAsset(asset: MediaAssetRow, files: MediaAssetFileRow[]) {
  return {
    id: asset.id,
    title: asset.title,
    alt: asset.alt,
    status: asset.status,
    files: files.map((file) => ({
      id: file.id,
      role: file.role,
      kind: file.kind,
      url: publicMediaUrl(file.url),
      storageKey: file.storageKey,
      mimeType: file.mimeType,
      byteSize: file.byteSize,
      width: file.width,
      height: file.height,
      createdAt: file.createdAt.toISOString(),
    })),
    createdAt: asset.createdAt.toISOString(),
    updatedAt: asset.updatedAt.toISOString(),
  };
}

function groupBy<T>(items: T[], keyFn: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyFn(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}

function textField(value: FormEntry | null) {
  return typeof value === "string" ? value.trim() : "";
}

function nullableTextField(value: FormEntry | null) {
  const text = textField(value);
  return text === "" ? null : text;
}

function createId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}
