import { db } from "@ecommerce-platform/db";
import { banners } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { createBannerSchema } from "../schemas";
import { createId, ensureBannerScheduleAvailable } from "./helpers";
import type { z } from "zod";

type CreateBannerInput = z.infer<typeof createBannerSchema>;

export async function createBanner(input: CreateBannerInput) {
  const bannerId = createId("ban");
  const startsAt = input.startsAt ? new Date(input.startsAt) : null;
  const endsAt = input.endsAt ? new Date(input.endsAt) : null;

  await ensureBannerScheduleAvailable({
    blockKey: input.blockKey,
    active: input.active,
    startsAt,
    endsAt,
  });

  await db.insert(banners).values({
    id: bannerId,
    blockKey: input.blockKey,
    title: input.title,
    message: input.message,
    ctaLabel: input.ctaLabel ?? null,
    ctaHref: input.ctaHref ?? null,
    active: input.active,
    startsAt,
    endsAt,
  });

  const [banner] = await db.select().from(banners).where(eq(banners.id, bannerId)).limit(1);

  if (!banner) {
    throw notFound("BANNER_NOT_FOUND", "Banner not found");
  }

  return banner;
}
