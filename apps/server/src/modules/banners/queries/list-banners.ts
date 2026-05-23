import { db } from "@ecommerce-platform/db";
import { banners } from "@ecommerce-platform/db/schema";
import { and, asc, eq, gt, isNull, lte, or, type SQL } from "drizzle-orm";
import type { BannerBlockKey } from "../types";

export async function listStorefrontBanners(now = new Date()) {
  return db
    .select()
    .from(banners)
    .where(
      and(
        eq(banners.active, true),
        or(isNull(banners.startsAt), lte(banners.startsAt, now)),
        or(isNull(banners.endsAt), gt(banners.endsAt, now)),
      ),
    )
    .orderBy(asc(banners.blockKey), asc(banners.createdAt));
}

export async function listAdminBanners(options: {
  blockKey?: BannerBlockKey;
  active?: boolean;
} = {}) {
  const conditions: SQL[] = [];

  if (options.blockKey) {
    conditions.push(eq(banners.blockKey, options.blockKey));
  }

  if (options.active !== undefined) {
    conditions.push(eq(banners.active, options.active));
  }

  return db
    .select()
    .from(banners)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(banners.blockKey), asc(banners.createdAt));
}
