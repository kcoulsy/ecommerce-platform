import { useQuery } from "@tanstack/react-query";

import { topBannerQueryOptions } from "./queries";

export function useTopBanner() {
  return useQuery(topBannerQueryOptions);
}
