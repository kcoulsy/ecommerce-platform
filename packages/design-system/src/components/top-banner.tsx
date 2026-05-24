"use client";

import { Banner } from "../primitives/banner";

export interface TopBannerProps {
  id: string;
  title?: string;
  message: string;
  ctaLabel?: string;
  ctaHref?: string;
  endsAt?: string | Date | null;
}

export function TopBanner({ ...bannerProps }: TopBannerProps) {
  return <Banner variant="primary" {...bannerProps} />;
}
