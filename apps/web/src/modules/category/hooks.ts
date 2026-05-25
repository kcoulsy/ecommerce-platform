import { useQuery } from "@tanstack/react-query";

import { apiGet } from "@/modules/shared/api";

import type { CategoryPayload } from "./types";

export function useCategory(slug: string) {
  return useQuery({
    queryKey: ["storefront", "categories", slug],
    queryFn: async () => apiGet<CategoryPayload>(`/v1/categories/${slug}`),
    enabled: Boolean(slug) && slug !== "all" && slug !== "new",
  });
}
