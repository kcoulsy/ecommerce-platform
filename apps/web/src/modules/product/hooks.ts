import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import { apiGet } from "@/modules/shared/api";

import type { ProductListPayload, ProductPayload } from "./types";

export function useProduct(slug: string) {
  return useQuery({
    queryKey: ["storefront", "products", slug],
    queryFn: async () => apiGet<ProductPayload>(`/v1/products/${slug}`),
    enabled: Boolean(slug),
  });
}

export function useProducts(options: {
  category?: string;
  q?: string;
  limit?: number;
  enabled?: boolean;
}) {
  return useInfiniteQuery({
    queryKey: ["storefront", "products", options],
    queryFn: async ({ pageParam }) =>
      apiGet<ProductListPayload>("/v1/products", {
        category: options.category,
        q: options.q,
        limit: options.limit ?? 24,
        cursor: pageParam,
      }),
    enabled: options.enabled ?? true,
    getNextPageParam: (lastPage) => lastPage.pageInfo.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
  });
}
