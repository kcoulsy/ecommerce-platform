import type { BannerRow } from "../types";

export function mapStorefrontBanner(banner: BannerRow) {
  return {
    id: banner.id,
    blockKey: banner.blockKey,
    title: banner.title,
    message: banner.message,
    ctaLabel: banner.ctaLabel,
    ctaHref: banner.ctaHref,
    startsAt: banner.startsAt?.toISOString() ?? null,
    endsAt: banner.endsAt?.toISOString() ?? null,
  };
}

export function mapAdminBanner(banner: BannerRow) {
  return {
    ...mapStorefrontBanner(banner),
    active: banner.active,
    createdAt: banner.createdAt.toISOString(),
    updatedAt: banner.updatedAt.toISOString(),
  };
}
