import { z } from "@hono/zod-openapi";

export const bannerBlockKeySchema = z.enum(["top_site"]);

const optionalDateTimeSchema = z.string().datetime().nullable().optional();
const ctaHrefSchema = z
  .string()
  .trim()
  .min(1)
  .max(2_000)
  .refine((value) => value.startsWith("/") || z.url().safeParse(value).success, {
    message: "CTA href must be an absolute URL or site-relative path",
  });

export const listBannersQuerySchema = z.object({
  blockKey: bannerBlockKeySchema.optional(),
  active: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
});

const bannerInputSchema = z.object({
  blockKey: bannerBlockKeySchema,
  title: z.string().trim().min(1).max(160),
  message: z.string().trim().min(1).max(500),
  ctaLabel: z.string().trim().min(1).max(80).nullable().optional(),
  ctaHref: ctaHrefSchema.nullable().optional(),
  active: z.boolean().default(true),
  startsAt: optionalDateTimeSchema,
  endsAt: optionalDateTimeSchema,
});

export const createBannerSchema = bannerInputSchema.refine(hasValidSchedule, {
  message: "endsAt must be after startsAt",
  path: ["endsAt"],
});

export const updateBannerSchema = bannerInputSchema.partial().refine(hasValidSchedule, {
  message: "endsAt must be after startsAt",
  path: ["endsAt"],
});

function hasValidSchedule(input: { startsAt?: string | null; endsAt?: string | null }) {
  if (!input.startsAt || !input.endsAt) {
    return true;
  }

  return new Date(input.endsAt).getTime() > new Date(input.startsAt).getTime();
}
