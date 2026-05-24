import { z } from "@hono/zod-openapi";

export const mediaAssetStatusSchema = z.enum(["active", "archived"]);
export const mediaAssetRoleSchema = z.enum(["desktop", "mobile"]);
export const mediaAssetKindSchema = z.enum(["image", "video"]);
export const contentPageStatusSchema = z.enum(["draft", "published", "archived"]);
export const contentBlockTypeSchema = z.enum(["carousel", "media_grid", "media"]);

const linkHrefSchema = z
  .string()
  .trim()
  .min(1)
  .max(2_000)
  .refine((value) => value.startsWith("/") || z.url().safeParse(value).success, {
    message: "Link href must be an absolute URL or site-relative path",
  });

const blockTextSchema = z.string().trim().max(2_000).nullable().optional();
const blockShortTextSchema = z.string().trim().max(160).nullable().optional();

export const contentBlockConfigSchema = z.object({
  title: blockShortTextSchema,
  body: blockTextSchema,
  linkLabel: blockShortTextSchema,
  linkHref: linkHrefSchema.nullable().optional(),
  mediaAssetId: z.string().min(1).nullable().optional(),
  mediaAssetIds: z.array(z.string().min(1)).optional(),
  slides: z
    .array(
      z.object({
        mediaAssetId: z.string().min(1),
        title: blockShortTextSchema,
        body: blockTextSchema,
        linkLabel: blockShortTextSchema,
        linkHref: linkHrefSchema.nullable().optional(),
      }),
    )
    .optional(),
  video: z
    .object({
      autoplay: z.boolean().optional(),
      controls: z.boolean().optional(),
      loop: z.boolean().optional(),
      muted: z.boolean().optional(),
    })
    .optional(),
});

export const contentBlockInputSchema = z
  .object({
    type: contentBlockTypeSchema,
    sortOrder: z.number().int().min(0).optional(),
    config: contentBlockConfigSchema,
  })
  .superRefine((block, ctx) => {
    if (block.type === "media" && !block.config.mediaAssetId) {
      ctx.addIssue({
        code: "custom",
        message: "Media block requires mediaAssetId",
        path: ["config", "mediaAssetId"],
      });
    }

    if (block.type === "media_grid" && (block.config.mediaAssetIds?.length ?? 0) === 0) {
      ctx.addIssue({
        code: "custom",
        message: "Media grid block requires at least one media asset",
        path: ["config", "mediaAssetIds"],
      });
    }

    if (block.type === "carousel" && (block.config.slides?.length ?? 0) === 0) {
      ctx.addIssue({
        code: "custom",
        message: "Carousel block requires at least one slide",
        path: ["config", "slides"],
      });
    }
  });

export const createContentPageSchema = z.object({
  title: z.string().trim().min(1).max(160),
  slug: z.string().trim().min(1).max(180),
  status: contentPageStatusSchema.default("draft"),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
  blocks: z.array(contentBlockInputSchema).default([]),
});

export const updateContentPageSchema = createContentPageSchema.partial();

export const listContentPagesQuerySchema = z.object({
  status: contentPageStatusSchema.optional(),
  q: z.string().trim().min(1).max(160).optional(),
});

export const listMediaAssetsQuerySchema = z.object({
  status: mediaAssetStatusSchema.optional(),
  q: z.string().trim().min(1).max(160).optional(),
});

export const updateMediaAssetSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  alt: z.string().trim().max(320).nullable().optional(),
  status: mediaAssetStatusSchema.optional(),
});
