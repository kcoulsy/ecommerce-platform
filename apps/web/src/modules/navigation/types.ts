import type { HeaderNavigationItem } from "@ecommerce-platform/design-system/components/header";

export type NavigationLinkResponse = {
  id: string;
  label: string;
  url: string | null;
  targetType: "url" | "category" | "collection" | "product";
  targetId: string | null;
  active: boolean;
  groups: NavigationGroupResponse[];
};

export type NavigationGroupResponse = {
  id: string;
  title: string;
  active: boolean;
  links: NavigationLinkResponse[];
};

export type NavigationMenuResponse = {
  id: string;
  handle: string;
  title: string;
  active: boolean;
  links: NavigationLinkResponse[];
  groups: NavigationGroupResponse[];
};

export type StorefrontNavigationItem = HeaderNavigationItem;
