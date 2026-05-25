import { db } from "@ecommerce-platform/db";
import { navigationGroups, navigationLinks, navigationMenus } from "@ecommerce-platform/db/schema";
import { and, asc, eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type {
  NavigationGroupRow,
  NavigationGroupView,
  NavigationLinkRow,
  NavigationLinkView,
  NavigationMenuView,
} from "../types";

export async function getNavigationMenuById(
  menuId: string,
  options: { storefrontOnly?: boolean } = {},
) {
  const [menu] = await db
    .select()
    .from(navigationMenus)
    .where(
      options.storefrontOnly
        ? and(eq(navigationMenus.id, menuId), eq(navigationMenus.active, true))
        : eq(navigationMenus.id, menuId),
    )
    .limit(1);

  if (!menu) {
    throw notFound("NAVIGATION_MENU_NOT_FOUND", "Navigation menu not found");
  }

  return hydrateNavigationMenu(menu, options);
}

export async function getNavigationMenuByHandle(
  handle: string,
  options: { storefrontOnly?: boolean } = {},
) {
  const [menu] = await db
    .select()
    .from(navigationMenus)
    .where(
      options.storefrontOnly
        ? and(eq(navigationMenus.handle, handle), eq(navigationMenus.active, true))
        : eq(navigationMenus.handle, handle),
    )
    .limit(1);

  if (!menu) {
    throw notFound("NAVIGATION_MENU_NOT_FOUND", "Navigation menu not found");
  }

  return hydrateNavigationMenu(menu, options);
}

export async function getNavigationMenuByLocation(
  location: "header" | "footer",
  options: { storefrontOnly?: boolean } = {},
) {
  const [menu] = await db
    .select()
    .from(navigationMenus)
    .where(
      options.storefrontOnly
        ? and(eq(navigationMenus.location, location), eq(navigationMenus.active, true))
        : eq(navigationMenus.location, location),
    )
    .orderBy(asc(navigationMenus.updatedAt), asc(navigationMenus.handle))
    .limit(1);

  if (!menu) {
    throw notFound("NAVIGATION_MENU_NOT_FOUND", "Navigation menu not found");
  }

  return hydrateNavigationMenu(menu, options);
}

export async function hydrateNavigationMenu(
  menu: typeof navigationMenus.$inferSelect,
  options: { storefrontOnly?: boolean } = {},
): Promise<NavigationMenuView> {
  const groups = await db
    .select()
    .from(navigationGroups)
    .where(
      options.storefrontOnly
        ? and(eq(navigationGroups.menuId, menu.id), eq(navigationGroups.active, true))
        : eq(navigationGroups.menuId, menu.id),
    )
    .orderBy(asc(navigationGroups.sortOrder), asc(navigationGroups.title));

  const links = await db
    .select()
    .from(navigationLinks)
    .where(
      options.storefrontOnly
        ? and(eq(navigationLinks.menuId, menu.id), eq(navigationLinks.active, true))
        : eq(navigationLinks.menuId, menu.id),
    )
    .orderBy(asc(navigationLinks.sortOrder), asc(navigationLinks.label));

  return {
    ...menu,
    links: topLevelLinks(links, groups),
    groups: rootGroups(groups, links),
  };
}

function topLevelLinks(
  links: NavigationLinkRow[],
  groups: NavigationGroupRow[],
): NavigationLinkView[] {
  return links
    .filter((link) => link.groupId === null)
    .map((link) => ({
      ...link,
      groups: groups
        .filter((group) => group.parentLinkId === link.id)
        .map((group) => groupWithLinks(group, links)),
    }));
}

function rootGroups(
  groups: NavigationGroupRow[],
  links: NavigationLinkRow[],
): NavigationGroupView[] {
  return groups
    .filter((group) => group.parentLinkId === null)
    .map((group) => groupWithLinks(group, links));
}

function groupWithLinks(
  group: NavigationGroupRow,
  links: NavigationLinkRow[],
): NavigationGroupView {
  return {
    ...group,
    links: links.filter((link) => link.groupId === group.id),
  };
}
