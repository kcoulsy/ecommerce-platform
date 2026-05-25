import { describe, expect, test } from "vitest";

import { mapFooterNavigationMenu, mapNavigationMenu } from "./mappers";
import type { NavigationMenuResponse } from "./types";

const menu: NavigationMenuResponse = {
  id: "nav_1",
  handle: "header",
  title: "Header",
  active: true,
  links: [
    {
      id: "link_shop",
      label: "Shop",
      url: "/shop",
      targetType: "url",
      targetId: null,
      active: true,
      groups: [
        {
          id: "group_categories",
          title: "Categories",
          active: true,
          links: [
            {
              id: "link_category",
              label: "Shirts",
              url: null,
              targetType: "category",
              targetId: "cat_shirts",
              active: true,
              groups: [],
            },
            {
              id: "link_hidden",
              label: "Hidden",
              url: "/hidden",
              targetType: "url",
              targetId: null,
              active: false,
              groups: [],
            },
          ],
        },
      ],
    },
  ],
  groups: [],
};

describe("navigation mappers", () => {
  test("maps server navigation into design-system header navigation", () => {
    expect(mapNavigationMenu(menu)).toEqual([
      {
        id: "link_shop",
        label: "Shop",
        url: "/shop",
        groups: [
          {
            id: "group_categories",
            title: "Categories",
            links: [{ id: "link_category", label: "Shirts", url: "/category/cat_shirts" }],
          },
        ],
      },
    ]);
  });

  test("maps footer groups from server navigation", () => {
    expect(
      mapFooterNavigationMenu({
        ...menu,
        links: [],
        groups: [
          {
            id: "group_support",
            title: "Support",
            active: true,
            links: [
              {
                id: "link_returns",
                label: "Returns",
                url: "/returns",
                targetType: "url",
                targetId: null,
                active: true,
                groups: [],
              },
              {
                id: "link_hidden",
                label: "Hidden",
                url: "/hidden",
                targetType: "url",
                targetId: null,
                active: false,
                groups: [],
              },
            ],
          },
        ],
      }),
    ).toEqual([
      {
        title: "Support",
        links: [{ name: "Returns", href: "/returns" }],
      },
    ]);
  });
});
