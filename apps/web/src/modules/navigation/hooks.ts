import { useQuery } from "@tanstack/react-query";

import { footerNavigationQueryOptions, headerNavigationQueryOptions } from "./queries";
import type { StorefrontNavigationItem } from "./types";

export const fallbackNavigation: StorefrontNavigationItem[] = [
  { id: "all", label: "All Products", url: "/category/all", groups: [] },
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
