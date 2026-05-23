import { z } from "@hono/zod-openapi";

export const navigationLocationSchema = z.enum(["header", "footer"]);
export const navigationTargetTypeSchema = z.enum(["url", "category", "collection", "product"]);

const linkInputSchema = z
  .object({
    label: z.string().trim().min(1).max(160),
    url: z.string().trim().min(1).max(2_000).optional(),
    targetType: navigationTargetTypeSchema.default("url"),
    targetId: z.string().trim().min(1).optional(),
    sortOrder: z.number().int().min(0).default(0),
    active: z.boolean().default(true),
  })
  .superRefine((input, ctx) => {
    if (input.targetType === "url" && !input.url) {
      ctx.addIssue({
        code: "custom",
        message: "URL links require a url",
        path: ["url"],
      });
    }

    if (input.targetType !== "url" && !input.targetId) {
      ctx.addIssue({
        code: "custom",
        message: "Catalog links require a targetId",
        path: ["targetId"],
      });
    }
  });

const groupInputSchema: z.ZodType<{
  title: string;
  sortOrder: number;
  active: boolean;
  links: z.infer<typeof linkInputSchema>[];
}> = z.object({
  title: z.string().trim().min(1).max(160),
  sortOrder: z.number().int().min(0).default(0),
  active: z.boolean().default(true),
  links: z.array(linkInputSchema).default([]),
});

const headerLinkInputSchema = linkInputSchema.extend({
  groups: z.array(groupInputSchema).default([]),
});

export const createNavigationMenuSchema = z.object({
  handle: z.string().trim().min(1).max(120),
  location: navigationLocationSchema,
  title: z.string().trim().min(1).max(160),
  active: z.boolean().default(true),
});

export const updateNavigationMenuSchema = createNavigationMenuSchema
  .partial()
  .refine(
    (input) =>
      input.handle !== undefined ||
      input.location !== undefined ||
      input.title !== undefined ||
      input.active !== undefined,
    {
      message: "At least one field is required",
    },
  );

export const replaceNavigationStructureSchema = z.object({
  links: z.array(headerLinkInputSchema).default([]),
  groups: z.array(groupInputSchema).default([]),
});

export type LinkInput = z.infer<typeof linkInputSchema>;
export type HeaderLinkInput = z.infer<typeof headerLinkInputSchema>;
export type GroupInput = z.infer<typeof groupInputSchema>;
