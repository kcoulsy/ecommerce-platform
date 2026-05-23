import type {
  navigationGroups,
  navigationLinks,
  navigationMenus,
} from "@ecommerce-platform/db/schema";

export type NavigationMenuRow = typeof navigationMenus.$inferSelect;
export type NavigationGroupRow = typeof navigationGroups.$inferSelect;
export type NavigationLinkRow = typeof navigationLinks.$inferSelect;

export type NavigationLinkView = NavigationLinkRow & {
  groups: NavigationGroupView[];
};

export type NavigationGroupView = NavigationGroupRow & {
  links: NavigationLinkRow[];
};

export type NavigationMenuView = NavigationMenuRow & {
  links: NavigationLinkView[];
  groups: NavigationGroupView[];
};
