import { relations } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  integer,
  index,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });
const boolean = (name: string) => integer(name, { mode: "boolean" });

export const navigationMenus = sqliteTable(
  "navigation_menus",
  {
    id: text("id").primaryKey(),
    handle: text("handle").notNull(),
    location: text("location").notNull(),
    title: text("title").notNull(),
    active: boolean("active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("navigation_menus_handle_idx").on(table.handle),
    index("navigation_menus_location_active_idx").on(table.location, table.active),
  ],
);

export const navigationLinks = sqliteTable(
  "navigation_links",
  {
    id: text("id").primaryKey(),
    menuId: text("menu_id")
      .notNull()
      .references(() => navigationMenus.id, { onDelete: "cascade" }),
    groupId: text("group_id").references((): AnySQLiteColumn => navigationGroups.id, {
      onDelete: "cascade",
    }),
    label: text("label").notNull(),
    url: text("url"),
    targetType: text("target_type").default("url").notNull(),
    targetId: text("target_id"),
    sortOrder: integer("sort_order").default(0).notNull(),
    active: boolean("active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("navigation_links_menu_id_idx").on(table.menuId),
    index("navigation_links_group_id_idx").on(table.groupId),
    index("navigation_links_sort_order_idx").on(table.sortOrder),
  ],
);

export const navigationGroups = sqliteTable(
  "navigation_groups",
  {
    id: text("id").primaryKey(),
    menuId: text("menu_id")
      .notNull()
      .references(() => navigationMenus.id, { onDelete: "cascade" }),
    parentLinkId: text("parent_link_id").references((): AnySQLiteColumn => navigationLinks.id, {
      onDelete: "cascade",
    }),
    title: text("title").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    active: boolean("active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("navigation_groups_menu_id_idx").on(table.menuId),
    index("navigation_groups_parent_link_id_idx").on(table.parentLinkId),
    index("navigation_groups_sort_order_idx").on(table.sortOrder),
  ],
);

export const navigationMenusRelations = relations(navigationMenus, ({ many }) => ({
  groups: many(navigationGroups),
  links: many(navigationLinks),
}));

export const navigationGroupsRelations = relations(navigationGroups, ({ one, many }) => ({
  menu: one(navigationMenus, {
    fields: [navigationGroups.menuId],
    references: [navigationMenus.id],
  }),
  parentLink: one(navigationLinks, {
    fields: [navigationGroups.parentLinkId],
    references: [navigationLinks.id],
  }),
  links: many(navigationLinks),
}));

export const navigationLinksRelations = relations(navigationLinks, ({ one, many }) => ({
  menu: one(navigationMenus, {
    fields: [navigationLinks.menuId],
    references: [navigationMenus.id],
  }),
  group: one(navigationGroups, {
    fields: [navigationLinks.groupId],
    references: [navigationGroups.id],
  }),
  groups: many(navigationGroups),
}));
