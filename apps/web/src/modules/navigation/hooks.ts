import { useQuery } from "@tanstack/react-query";

import { footerNavigationQueryOptions, headerNavigationQueryOptions } from "./queries";
import type { StorefrontNavigationItem } from "./types";

export const fallbackNavigation: StorefrontNavigationItem[] = [
  {
    id: "shop",
    label: "Shop",
    url: "/category/all",
    groups: [
      {
        id: "featured",
        title: "Featured",
        links: [
          { id: "view-all", label: "View All", url: "/category/all" },
          { id: "view-new", label: "View New", url: "/category/new" },
        ],
      },
    ],
  },
  { id: "furniture", label: "Furniture", url: "/category/furniture", groups: [] },
  { id: "lighting", label: "Lighting", url: "/category/lighting", groups: [] },
  { id: "textiles", label: "Textiles", url: "/category/textiles", groups: [] },
  { id: "decor", label: "Decor", url: "/category/decor", groups: [] },
];

export function useHeaderNavigation() {
  return useQuery(headerNavigationQueryOptions);
}

export function useFooterNavigation() {
  return useQuery(footerNavigationQueryOptions);
}
