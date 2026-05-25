import { queryOptions } from "@tanstack/react-query";

import { ApiError, apiGet } from "@/modules/shared/api";

import { mapFooterNavigationMenu, mapNavigationMenu } from "./mappers";
import type { NavigationMenuResponse } from "./types";

type NavigationMenuPayload = {
  data: NavigationMenuResponse;
};

const fallbackFooterNavigation = [
  {
    title: "Shop",
    links: [
      { name: "All Products", href: "/category/all" },
      { name: "Furniture", href: "/category/furniture" },
      { name: "Lighting", href: "/category/lighting" },
      { name: "Textiles", href: "/category/textiles" },
      { name: "Decor", href: "/category/decor" },
    ],
  },
  {
    title: "Support",
    links: [
      { name: "Contact Us", href: "/contact" },
      { name: "FAQs", href: "/faqs" },
      { name: "Shipping", href: "/shipping" },
      { name: "Returns", href: "/returns" },
    ],
  },
  {
    title: "Company",
    links: [
      { name: "About", href: "/about" },
      { name: "Careers", href: "/careers" },
      { name: "Press", href: "/press" },
    ],
  },
];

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
    try {
      const payload = await apiGet<NavigationMenuPayload>("/v1/navigation/footer");
      return mapFooterNavigationMenu(payload.data);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return fallbackFooterNavigation;
      }

      throw error;
    }
  },
  retry: false,
});
