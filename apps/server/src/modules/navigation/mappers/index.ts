import type {
  NavigationGroupRow,
  NavigationGroupView,
  NavigationLinkRow,
  NavigationLinkView,
  NavigationMenuView,
} from "../types";

export type NavigationLinkResponse = {
  id: string;
  menuId: string;
  groupId: string | null;
  label: string;
  url: string | null;
  targetType: string;
  targetId: string | null;
  sortOrder: number;
  active: boolean;
  groups: NavigationGroupResponse[];
  createdAt: string;
  updatedAt: string;
};

export type NavigationGroupResponse = {
  id: string;
  menuId: string;
  parentLinkId: string | null;
  title: string;
  sortOrder: number;
  active: boolean;
  links: NavigationLinkResponse[];
  createdAt: string;
  updatedAt: string;
};

export type NavigationMenuResponse = ReturnType<typeof mapNavigationMenu>;

export function mapNavigationMenu(menu: NavigationMenuView) {
  return {
    id: menu.id,
    handle: menu.handle,
    location: menu.location,
    title: menu.title,
    active: menu.active,
    links: menu.links.map(mapNavigationLink),
    groups: menu.groups.map(mapNavigationGroup),
    createdAt: menu.createdAt.toISOString(),
    updatedAt: menu.updatedAt.toISOString(),
  };
}

export function mapNavigationMenuSummary(menu: NavigationMenuView) {
  return {
    id: menu.id,
    handle: menu.handle,
    location: menu.location,
    title: menu.title,
    active: menu.active,
    linkCount: menu.links.reduce(
      (count, link) =>
        count +
        1 +
        link.groups.reduce(
          (groupCount: number, group: NavigationGroupView) => groupCount + group.links.length,
          0,
        ),
      menu.groups.reduce((count, group) => count + group.links.length, 0),
    ),
    groupCount:
      menu.groups.length + menu.links.reduce((count, link) => count + link.groups.length, 0),
    createdAt: menu.createdAt.toISOString(),
    updatedAt: menu.updatedAt.toISOString(),
  };
}

function mapNavigationLink(link: NavigationLinkView | NavigationLinkRow): NavigationLinkResponse {
  return {
    id: link.id,
    menuId: link.menuId,
    groupId: link.groupId,
    label: link.label,
    url: link.url,
    targetType: link.targetType,
    targetId: link.targetId,
    sortOrder: link.sortOrder,
    active: link.active,
    groups: "groups" in link ? link.groups.map(mapNavigationGroup) : [],
    createdAt: link.createdAt.toISOString(),
    updatedAt: link.updatedAt.toISOString(),
  };
}

function mapNavigationGroup(
  group: NavigationGroupView | NavigationGroupRow,
): NavigationGroupResponse {
  return {
    id: group.id,
    menuId: group.menuId,
    parentLinkId: group.parentLinkId,
    title: group.title,
    sortOrder: group.sortOrder,
    active: group.active,
    links: "links" in group ? group.links.map(mapNavigationLink) : [],
    createdAt: group.createdAt.toISOString(),
    updatedAt: group.updatedAt.toISOString(),
  };
}
