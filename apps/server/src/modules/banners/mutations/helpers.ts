import { db } from "@ecommerce-platform/db";
import { banners } from "@ecommerce-platform/db/schema";
import { and, eq, ne } from "drizzle-orm";
import { conflict } from "../../../lib/api-error";

export function createId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}

export async function ensureBannerScheduleAvailable(input: {
  blockKey: string;
  active: boolean;
  startsAt?: Date | null;
  endsAt?: Date | null;
  exceptId?: string;
}) {
  if (!input.active) {
    return;
  }

  const conditions = [eq(banners.blockKey, input.blockKey), eq(banners.active, true)];

  if (input.exceptId) {
    conditions.push(ne(banners.id, input.exceptId));
  }

  const existing = await db
    .select({
      id: banners.id,
      title: banners.title,
      startsAt: banners.startsAt,
      endsAt: banners.endsAt,
    })
    .from(banners)
    .where(and(...conditions));

  const overlappingBanner = existing.find((banner) =>
    schedulesOverlap(
      { startsAt: input.startsAt ?? null, endsAt: input.endsAt ?? null },
      { startsAt: banner.startsAt, endsAt: banner.endsAt },
    ),
  );

  if (overlappingBanner) {
    throw conflict("BANNER_SCHEDULE_CONFLICT", "Banner schedule overlaps an active banner", {
      conflictingBanner: {
        id: overlappingBanner.id,
        title: overlappingBanner.title,
        startsAt: overlappingBanner.startsAt?.toISOString() ?? null,
        endsAt: overlappingBanner.endsAt?.toISOString() ?? null,
      },
    });
  }
}

function schedulesOverlap(
  left: { startsAt: Date | null; endsAt: Date | null },
  right: { startsAt: Date | null; endsAt: Date | null },
) {
  const leftStart = left.startsAt?.getTime() ?? Number.NEGATIVE_INFINITY;
  const leftEnd = left.endsAt?.getTime() ?? Number.POSITIVE_INFINITY;
  const rightStart = right.startsAt?.getTime() ?? Number.NEGATIVE_INFINITY;
  const rightEnd = right.endsAt?.getTime() ?? Number.POSITIVE_INFINITY;

  return leftStart < rightEnd && rightStart < leftEnd;
}
