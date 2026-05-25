export type ApiCategory = {
  id: string;
  name: string;
  slug: string;
};

export type ApiProductMedia = {
  id: string;
  url: string;
  alt: string | null;
  sortOrder: number;
};

export type ApiVariantAttribute = {
  attribute: {
    id: string;
    name: string;
    slug: string;
  };
  option: {
    id: string;
    name: string;
    slug: string;
  };
};

export type ApiVariant = {
  id: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  currency: string;
  mediaUrl: string | null;
  active: boolean;
  isDefault: boolean;
  attributes: ApiVariantAttribute[];
  inventory?: {
    quantityOnHand: number;
    quantityReserved: number;
  };
};

export type ApiProduct = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  media: ApiProductMedia[];
  variants: ApiVariant[];
  categories: ApiCategory[];
};

export type ProductListPayload = {
  data: ApiProduct[];
  pageInfo: {
    nextCursor: string | null;
    hasNextPage: boolean;
  };
};

export type ProductPayload = {
  data: ApiProduct;
};
