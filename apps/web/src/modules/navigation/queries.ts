import { queryOptions } from "@tanstack/react-query";

import { apiGet } from "@/modules/shared/api";

import { mapFooterNavigationMenu, mapNavigationMenu } from "./mappers";
import type { NavigationMenuResponse } from "./types";

type NavigationMenuPayload = {
  data: NavigationMenuResponse;
};

export const headerNavigationQueryOptions = queryOptions({
  queryKey: ["storefront", "navigation", "header"],
  queryFn: async () => {
    const payload = await apiGet<NavigationMenuPayload>("/v1/navigation/header");
    return mapNavigationMenu(payload.data);
  },
  retry: false,
});

export const footerNavigationQueryOptions = queryOptions({
  queryKey: ["storefront", "navigation", "footer"],
  queryFn: async () => {
    const payload = await apiGet<NavigationMenuPayload>("/v1/navigation/footer");
    return mapFooterNavigationMenu(payload.data);
  },
  retry: false,
});
