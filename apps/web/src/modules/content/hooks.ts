import { useQuery } from "@tanstack/react-query";

import { apiGet } from "@/modules/shared/api";

import type { ContentPagePayload } from "./types";

export function useHomeContent() {
  return useQuery({
    queryKey: ["storefront", "content", "home"],
    queryFn: async () => apiGet<ContentPagePayload>("/v1/content/pages/home"),
    retry: false,
  });
}
