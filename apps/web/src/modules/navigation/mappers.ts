import type {
  NavigationGroupResponse,
  NavigationLinkResponse,
  NavigationMenuResponse,
  StorefrontNavigationItem,
} from "./types";

export function mapNavigationMenu(menu: NavigationMenuResponse): StorefrontNavigationItem[] {
  const topLevelGroups = menu.groups
    .filter((group) => group.active)
    .map(mapNavigationGroup);

  return menu.links
    .filter((link) => link.active)
    .map((link) => ({
      id: link.id,
      label: link.label,
      url: link.url,
      groups: [
        ...link.groups.filter((group) => group.active).map(mapNavigationGroup),
        ...topLevelGroups,
      ],
    }));
}

export function mapFooterNavigationMenu(menu: NavigationMenuResponse) {
  return menu.groups
    .filter((group) => group.active)
    .map((group) => ({
      title: group.title,
      links: group.links
        .filter((link) => link.active)
        .map((link) => ({
          name: link.label,
          href: linkUrl(link) ?? "#",
        })),
    }))
    .filter((group) => group.links.length > 0);
}

function mapNavigationGroup(group: NavigationGroupResponse) {
  return {
    id: group.id,
    title: group.title,
    links: group.links.filter((link) => link.active).map(mapNavigationLink),
  };
}

function mapNavigationLink(link: NavigationLinkResponse) {
  return {
    id: link.id,
    label: link.label,
    url: linkUrl(link),
  };
}

function linkUrl(link: NavigationLinkResponse) {
  if (link.url) return link.url;
  if (!link.targetId) return null;

  if (link.targetType === "category") return `/category/${link.targetId}`;
  if (link.targetType === "collection") return `/category/${link.targetId}`;
  if (link.targetType === "product") return `/product/${link.targetId}`;

  return null;
}
