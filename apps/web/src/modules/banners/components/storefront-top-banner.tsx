import { TopBanner } from "@ecommerce-platform/design-system/components/top-banner";

import { useTopBanner } from "../hooks";

export function StorefrontTopBanner() {
  const { data: banner } = useTopBanner();

  if (!banner) return null;

  return (
    <TopBanner
      id={banner.id}
      title={banner.title}
      message={banner.message}
      ctaLabel={banner.ctaLabel}
      ctaHref={banner.ctaHref}
      endsAt={banner.endsAt}
    />
  );
}
