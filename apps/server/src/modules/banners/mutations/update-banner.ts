import { db } from "@ecommerce-platform/db";
import { banners } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { conflict } from "../../../lib/api-error";
import { getBannerById } from "../queries/get-banner";
import type { updateBannerSchema } from "../schemas";
import { ensureBannerScheduleAvailable } from "./helpers";
import type { z } from "zod";

type UpdateBannerInput = z.infer<typeof updateBannerSchema>;

export async function updateBanner(bannerId: string, input: UpdateBannerInput) {
  const existing = await getBannerById(bannerId);

  if (Object.keys(input).length === 0) {
    throw conflict("BANNER_UPDATE_CONFLICT", "At least one banner field is required");
  }

  const next = {
    blockKey: input.blockKey ?? existing.blockKey,
    active: input.active ?? existing.active,
    startsAt: input.startsAt !== undefined ? parseOptionalDate(input.startsAt) : existing.startsAt,
    endsAt: input.endsAt !== undefined ? parseOptionalDate(input.endsAt) : existing.endsAt,
  };

  if (next.startsAt && next.endsAt && next.endsAt.getTime() <= next.startsAt.getTime()) {
    throw conflict("BANNER_SCHEDULE_CONFLICT", "endsAt must be after startsAt");
  }

  await ensureBannerScheduleAvailable({
    ...next,
    exceptId: bannerId,
  });

  await db
    .update(banners)
    .set({
      ...(input.blockKey !== undefined ? { blockKey: input.blockKey } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.message !== undefined ? { message: input.message } : {}),
      ...(input.ctaLabel !== undefined ? { ctaLabel: input.ctaLabel } : {}),
      ...(input.ctaHref !== undefined ? { ctaHref: input.ctaHref } : {}),
      ...(input.active !== undefined ? { active: input.active } : {}),
      ...(input.startsAt !== undefined ? { startsAt: parseOptionalDate(input.startsAt) } : {}),
      ...(input.endsAt !== undefined ? { endsAt: parseOptionalDate(input.endsAt) } : {}),
    })
    .where(eq(banners.id, bannerId));

  return getBannerById(bannerId);
}

function parseOptionalDate(value: string | null | undefined) {
  return value ? new Date(value) : null;
}
