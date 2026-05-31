import { relations } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { orderItems, orders, products, variants } from "./catalog";
import { user } from "./auth";

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });
const boolean = (name: string) => integer(name, { mode: "boolean" });

/** Bundle SKU variant → component variant × quantity (inventory derived from components). */
export const bundleComponents = sqliteTable(
  "bundle_components",
  {
    id: text("id").primaryKey(),
    bundleVariantId: text("bundle_variant_id")
      .notNull()
      .references(() => variants.id, { onDelete: "cascade" }),
    componentVariantId: text("component_variant_id")
      .notNull()
      .references(() => variants.id, { onDelete: "restrict" }),
    quantity: integer("quantity").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("bundle_components_bundle_component_idx").on(
      table.bundleVariantId,
      table.componentVariantId,
    ),
    index("bundle_components_bundle_variant_id_idx").on(table.bundleVariantId),
    index("bundle_components_component_variant_id_idx").on(table.componentVariantId),
  ],
);

/** Downloadable / licensed assets attached to a product (digital goods). */
export const digitalAssets = sqliteTable(
  "digital_assets",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    url: text("url").notNull(),
    deliveryType: text("delivery_type").default("download").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    maxDownloads: integer("max_downloads"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("digital_assets_product_id_idx").on(table.productId)],
);

/** Post-purchase access to a digital asset for a customer. */
export const orderEntitlements = sqliteTable(
  "order_entitlements",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    orderItemId: text("order_item_id")
      .notNull()
      .references(() => orderItems.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    digitalAssetId: text("digital_asset_id")
      .notNull()
      .references(() => digitalAssets.id, { onDelete: "restrict" }),
    accessToken: text("access_token").notNull(),
    downloadCount: integer("download_count").default(0).notNull(),
    maxDownloads: integer("max_downloads"),
    expiresAt: timestamp("expires_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("order_entitlements_access_token_idx").on(table.accessToken),
    index("order_entitlements_order_id_idx").on(table.orderId),
    index("order_entitlements_user_id_idx").on(table.userId),
    index("order_entitlements_order_item_id_idx").on(table.orderItemId),
  ],
);

/**
 * Optional price rules per variant (region, quantity tier, schedule).
 * Falls back to variants.price when no rule matches.
 */
export const variantPrices = sqliteTable(
  "variant_prices",
  {
    id: text("id").primaryKey(),
    variantId: text("variant_id")
      .notNull()
      .references(() => variants.id, { onDelete: "cascade" }),
    currency: text("currency").notNull(),
    countryCode: text("country_code"),
    minQuantity: integer("min_quantity").default(1).notNull(),
    price: integer("price").notNull(),
    compareAtPrice: integer("compare_at_price"),
    startsAt: timestamp("starts_at"),
    endsAt: timestamp("ends_at"),
    priority: integer("priority").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("variant_prices_variant_id_idx").on(table.variantId),
    index("variant_prices_variant_currency_country_idx").on(
      table.variantId,
      table.currency,
      table.countryCode,
    ),
  ],
);

export const bundleComponentsRelations = relations(bundleComponents, ({ one }) => ({
  bundleVariant: one(variants, {
    fields: [bundleComponents.bundleVariantId],
    references: [variants.id],
    relationName: "bundleVariant",
  }),
  componentVariant: one(variants, {
    fields: [bundleComponents.componentVariantId],
    references: [variants.id],
    relationName: "componentVariant",
  }),
}));

export const digitalAssetsRelations = relations(digitalAssets, ({ one, many }) => ({
  product: one(products, {
    fields: [digitalAssets.productId],
    references: [products.id],
  }),
  entitlements: many(orderEntitlements),
}));

export const orderEntitlementsRelations = relations(orderEntitlements, ({ one }) => ({
  order: one(orders, {
    fields: [orderEntitlements.orderId],
    references: [orders.id],
  }),
  orderItem: one(orderItems, {
    fields: [orderEntitlements.orderItemId],
    references: [orderItems.id],
  }),
  digitalAsset: one(digitalAssets, {
    fields: [orderEntitlements.digitalAssetId],
    references: [digitalAssets.id],
  }),
  user: one(user, {
    fields: [orderEntitlements.userId],
    references: [user.id],
  }),
}));

export const variantPricesRelations = relations(variantPrices, ({ one }) => ({
  variant: one(variants, {
    fields: [variantPrices.variantId],
    references: [variants.id],
  }),
}));
