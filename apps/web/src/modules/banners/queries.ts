import { queryOptions } from "@tanstack/react-query";

import { apiGet } from "@/modules/shared/api";

import type { BannersPayload, StorefrontBanner } from "./types";

function mapStorefrontBanner(banner: StorefrontBanner) {
  return {
    id: banner.id,
    title: banner.title,
    message: banner.message,
    ctaLabel: banner.ctaLabel ?? undefined,
    ctaHref: banner.ctaHref ?? undefined,
    endsAt: banner.endsAt ?? undefined,
  };
}

export const topBannerQueryOptions = queryOptions({
  queryKey: ["storefront", "banners", "top"],
  queryFn: async () => {
    const payload = await apiGet<BannersPayload>("/v1/banners");
    const topBanner = payload.data.find((b) => b.blockKey === "top_site");
    return topBanner ? mapStorefrontBanner(topBanner) : null;
  },
  retry: false,
});
