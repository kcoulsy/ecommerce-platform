export type ApiCategory = {
  id: string;
  name: string;
  slug: string;
  seoTitle: string | null;
  seoDescription: string | null;
  active: boolean;
};

export type CategoryPayload = {
  data: ApiCategory;
};
