export type StorefrontBanner = {
  id: string;
  blockKey: string;
  title: string;
  message: string;
  ctaLabel: string | null;
  ctaHref: string | null;
  startsAt: string | null;
  endsAt: string | null;
};

export type BannersPayload = {
  data: StorefrontBanner[];
};
