import { relations } from "drizzle-orm";
import { integer, index, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });

export type MediaAssetFileRole = "desktop" | "mobile";
export type MediaAssetKind = "image" | "video";
export type MediaAssetStatus = "active" | "archived";
export type ContentPageStatus = "draft" | "published" | "archived";
export type ContentBlockType = "carousel" | "media_grid" | "media";

export type ContentBlockConfig = {
  title?: string | null;
  body?: string | null;
  linkLabel?: string | null;
  linkHref?: string | null;
  mediaAssetId?: string | null;
  mediaAssetIds?: string[];
  slides?: Array<{
    mediaAssetId: string;
    title?: string | null;
    body?: string | null;
    linkLabel?: string | null;
    linkHref?: string | null;
  }>;
  video?: {
    autoplay?: boolean;
    controls?: boolean;
    loop?: boolean;
    muted?: boolean;
  };
};

export const mediaAssets = sqliteTable(
  "media_assets",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    alt: text("alt"),
    status: text("status").$type<MediaAssetStatus>().default("active").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("media_assets_status_created_at_idx").on(table.status, table.createdAt),
    index("media_assets_title_idx").on(table.title),
  ],
);

export const mediaAssetFiles = sqliteTable(
  "media_asset_files",
  {
    id: text("id").primaryKey(),
    mediaAssetId: text("media_asset_id")
      .notNull()
      .references(() => mediaAssets.id, { onDelete: "cascade" }),
    role: text("role").$type<MediaAssetFileRole>().notNull(),
    kind: text("kind").$type<MediaAssetKind>().notNull(),
    url: text("url").notNull(),
    storageKey: text("storage_key").notNull(),
    mimeType: text("mime_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    width: integer("width"),
    height: integer("height"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("media_asset_files_asset_role_idx").on(table.mediaAssetId, table.role),
    index("media_asset_files_media_asset_id_idx").on(table.mediaAssetId),
    index("media_asset_files_kind_idx").on(table.kind),
  ],
);

export const contentPages = sqliteTable(
  "content_pages",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    status: text("status").$type<ContentPageStatus>().default("draft").notNull(),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("content_pages_slug_idx").on(table.slug),
    index("content_pages_status_updated_at_idx").on(table.status, table.updatedAt),
  ],
);

export const contentBlocks = sqliteTable(
  "content_blocks",
  {
    id: text("id").primaryKey(),
    pageId: text("page_id")
      .notNull()
      .references(() => contentPages.id, { onDelete: "cascade" }),
    type: text("type").$type<ContentBlockType>().notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    config: text("config", { mode: "json" }).$type<ContentBlockConfig>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("content_blocks_page_sort_idx").on(table.pageId, table.sortOrder),
    index("content_blocks_type_idx").on(table.type),
  ],
);

export const mediaAssetsRelations = relations(mediaAssets, ({ many }) => ({
  files: many(mediaAssetFiles),
}));

export const mediaAssetFilesRelations = relations(mediaAssetFiles, ({ one }) => ({
  asset: one(mediaAssets, {
    fields: [mediaAssetFiles.mediaAssetId],
    references: [mediaAssets.id],
  }),
}));

export const contentPagesRelations = relations(contentPages, ({ many }) => ({
  blocks: many(contentBlocks),
}));

export const contentBlocksRelations = relations(contentBlocks, ({ one }) => ({
  page: one(contentPages, {
    fields: [contentBlocks.pageId],
    references: [contentPages.id],
  }),
}));
