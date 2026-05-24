import { relations } from "drizzle-orm";
import { integer, index, real, text, sqliteTable, uniqueIndex } from "drizzle-orm/sqlite-core";
import { user } from "./auth";
import { customers } from "./customers";

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });
const boolean = (name: string) => integer(name, { mode: "boolean" });

export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    productTypeId: text("product_type_id").references(() => productTypes.id, {
      onDelete: "set null",
    }),
    kind: text("kind").default("physical").notNull(),
    requiresShipping: boolean("requires_shipping").default(true).notNull(),
    trackInventory: boolean("track_inventory").default(true).notNull(),
    status: text("status").default("draft").notNull(),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("products_slug_idx").on(table.slug),
    index("products_status_created_at_idx").on(table.status, table.createdAt),
    index("products_product_type_id_idx").on(table.productTypeId),
    index("products_kind_status_idx").on(table.kind, table.status),
  ],
);

export const productMedia = sqliteTable(
  "product_media",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    alt: text("alt"),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("product_media_product_id_idx").on(table.productId)],
);

export const wishlists = sqliteTable(
  "wishlists",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    customerId: text("customer_id").references(() => customers.id, { onDelete: "set null" }),
    name: text("name").default("Wishlist").notNull(),
    isDefault: boolean("is_default").default(false).notNull(),
    visibility: text("visibility").default("private").notNull(),
    shareToken: text("share_token"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("wishlists_user_id_idx").on(table.userId),
    index("wishlists_customer_id_idx").on(table.customerId),
    uniqueIndex("wishlists_share_token_idx").on(table.shareToken),
  ],
);

export const wishlistItems = sqliteTable(
  "wishlist_items",
  {
    id: text("id").primaryKey(),
    wishlistId: text("wishlist_id")
      .notNull()
      .references(() => wishlists.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    variantId: text("variant_id").references(() => variants.id, { onDelete: "cascade" }),
    note: text("note"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("wishlist_items_wishlist_id_idx").on(table.wishlistId),
    index("wishlist_items_product_id_idx").on(table.productId),
    index("wishlist_items_variant_id_idx").on(table.variantId),
    uniqueIndex("wishlist_items_wishlist_product_variant_idx").on(
      table.wishlistId,
      table.productId,
      table.variantId,
    ),
  ],
);

export const attributes = sqliteTable(
  "attributes",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    scope: text("scope").default("product").notNull(),
    valueType: text("value_type").default("text").notNull(),
    unit: text("unit"),
    required: boolean("required").default(false).notNull(),
    filterable: boolean("filterable").default(false).notNull(),
    searchable: boolean("searchable").default(false).notNull(),
    multiValue: boolean("multi_value").default(false).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [uniqueIndex("attributes_slug_idx").on(table.slug)],
);

export const productTypes = sqliteTable(
  "product_types",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    kind: text("kind").default("physical").notNull(),
    active: boolean("active").default(true).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("product_types_slug_idx").on(table.slug),
    index("product_types_active_sort_idx").on(table.active, table.sortOrder),
  ],
);

export const attributeOptions = sqliteTable(
  "attribute_options",
  {
    id: text("id").primaryKey(),
    attributeId: text("attribute_id")
      .notNull()
      .references(() => attributes.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("attribute_options_attribute_id_idx").on(table.attributeId),
    uniqueIndex("attribute_options_attribute_slug_idx").on(table.attributeId, table.slug),
  ],
);

export const productTypeAttributes = sqliteTable(
  "product_type_attributes",
  {
    productTypeId: text("product_type_id")
      .notNull()
      .references(() => productTypes.id, { onDelete: "cascade" }),
    attributeId: text("attribute_id")
      .notNull()
      .references(() => attributes.id, { onDelete: "cascade" }),
    required: boolean("required").default(false).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (table) => [
    uniqueIndex("product_type_attributes_type_attribute_idx").on(
      table.productTypeId,
      table.attributeId,
    ),
    index("product_type_attributes_attribute_id_idx").on(table.attributeId),
  ],
);

export const productAttributes = sqliteTable(
  "product_attributes",
  {
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    attributeId: text("attribute_id")
      .notNull()
      .references(() => attributes.id, { onDelete: "cascade" }),
  },
  (table) => [
    uniqueIndex("product_attributes_product_attribute_idx").on(table.productId, table.attributeId),
  ],
);

export const productAttributeValues = sqliteTable(
  "product_attribute_values",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    attributeId: text("attribute_id")
      .notNull()
      .references(() => attributes.id, { onDelete: "cascade" }),
    textValue: text("text_value"),
    numberValue: real("number_value"),
    booleanValue: boolean("boolean_value"),
    optionId: text("option_id").references(() => attributeOptions.id, { onDelete: "restrict" }),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("product_attribute_values_product_attribute_idx").on(table.productId, table.attributeId),
    index("product_attribute_values_attribute_id_idx").on(table.attributeId),
    index("product_attribute_values_option_id_idx").on(table.optionId),
  ],
);

export const variants = sqliteTable(
  "variants",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull(),
    price: integer("price").notNull(),
    compareAtPrice: integer("compare_at_price"),
    currency: text("currency").default("USD").notNull(),
    inventoryPolicy: text("inventory_policy").default("deny_when_out_of_stock").notNull(),
    weightGrams: integer("weight_grams"),
    dimensions: text("dimensions", { mode: "json" }).$type<{
      width?: number;
      height?: number;
      depth?: number;
      unit?: string;
    }>(),
    mediaUrl: text("media_url"),
    active: boolean("active").default(true).notNull(),
    isDefault: boolean("is_default").default(false).notNull(),
    attributeSignature: text("attribute_signature").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("variants_sku_idx").on(table.sku),
    index("variants_product_id_idx").on(table.productId),
    index("variants_product_default_idx").on(table.productId, table.isDefault),
    uniqueIndex("variants_product_attribute_signature_idx").on(
      table.productId,
      table.attributeSignature,
    ),
  ],
);

export const variantAttributeValues = sqliteTable(
  "variant_attribute_values",
  {
    variantId: text("variant_id")
      .notNull()
      .references(() => variants.id, { onDelete: "cascade" }),
    attributeId: text("attribute_id")
      .notNull()
      .references(() => attributes.id, { onDelete: "cascade" }),
    optionId: text("option_id")
      .notNull()
      .references(() => attributeOptions.id, { onDelete: "restrict" }),
  },
  (table) => [
    uniqueIndex("variant_attribute_values_variant_attribute_idx").on(
      table.variantId,
      table.attributeId,
    ),
    index("variant_attribute_values_option_id_idx").on(table.optionId),
  ],
);

export const variantAttributeOverrides = sqliteTable(
  "variant_attribute_overrides",
  {
    id: text("id").primaryKey(),
    variantId: text("variant_id")
      .notNull()
      .references(() => variants.id, { onDelete: "cascade" }),
    attributeId: text("attribute_id")
      .notNull()
      .references(() => attributes.id, { onDelete: "cascade" }),
    textValue: text("text_value"),
    numberValue: real("number_value"),
    booleanValue: boolean("boolean_value"),
    optionId: text("option_id").references(() => attributeOptions.id, { onDelete: "restrict" }),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("variant_attribute_overrides_variant_attribute_idx").on(
      table.variantId,
      table.attributeId,
    ),
    index("variant_attribute_overrides_attribute_id_idx").on(table.attributeId),
    index("variant_attribute_overrides_option_id_idx").on(table.optionId),
  ],
);

export const variantInventory = sqliteTable("variant_inventory", {
  variantId: text("variant_id")
    .primaryKey()
    .references(() => variants.id, { onDelete: "cascade" }),
  quantityOnHand: integer("quantity_on_hand").default(0).notNull(),
  quantityReserved: integer("quantity_reserved").default(0).notNull(),
  inventoryPolicy: text("inventory_policy").default("deny_when_out_of_stock").notNull(),
  lowStockThreshold: integer("low_stock_threshold").default(0).notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const inventoryReservations = sqliteTable(
  "inventory_reservations",
  {
    id: text("id").primaryKey(),
    variantId: text("variant_id")
      .notNull()
      .references(() => variants.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull(),
    status: text("status").default("reserved").notNull(),
    checkoutSessionId: text("checkout_session_id"),
    orderId: text("order_id"),
    idempotencyKey: text("idempotency_key"),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("inventory_reservations_variant_id_idx").on(table.variantId),
    index("inventory_reservations_status_expires_at_idx").on(table.status, table.expiresAt),
    uniqueIndex("inventory_reservations_idempotency_key_idx").on(table.idempotencyKey),
  ],
);

export const inventoryAdjustments = sqliteTable(
  "inventory_adjustments",
  {
    id: text("id").primaryKey(),
    variantId: text("variant_id")
      .notNull()
      .references(() => variants.id, { onDelete: "cascade" }),
    delta: integer("delta").notNull(),
    reason: text("reason").notNull(),
    note: text("note"),
    actorId: text("actor_id"),
    quantityOnHandBefore: integer("quantity_on_hand_before").notNull(),
    quantityOnHandAfter: integer("quantity_on_hand_after").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("inventory_adjustments_variant_id_idx").on(table.variantId),
    index("inventory_adjustments_created_at_idx").on(table.createdAt),
  ],
);

export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    parentId: text("parent_id"),
    sortOrder: integer("sort_order").default(0).notNull(),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    active: boolean("active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("categories_slug_idx").on(table.slug),
    index("categories_parent_id_idx").on(table.parentId),
  ],
);

export const productCategories = sqliteTable(
  "product_categories",
  {
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (table) => [
    uniqueIndex("product_categories_product_category_idx").on(table.productId, table.categoryId),
    index("product_categories_category_id_idx").on(table.categoryId),
  ],
);

export const collections = sqliteTable(
  "collections",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    sortOrder: integer("sort_order").default(0).notNull(),
    active: boolean("active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [uniqueIndex("collections_slug_idx").on(table.slug)],
);

export const banners = sqliteTable(
  "banners",
  {
    id: text("id").primaryKey(),
    blockKey: text("block_key").notNull(),
    title: text("title").notNull(),
    message: text("message").notNull(),
    ctaLabel: text("cta_label"),
    ctaHref: text("cta_href"),
    active: boolean("active").default(true).notNull(),
    startsAt: timestamp("starts_at"),
    endsAt: timestamp("ends_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("banners_block_key_idx").on(table.blockKey),
    index("banners_active_idx").on(table.active),
    index("banners_schedule_idx").on(table.startsAt, table.endsAt),
  ],
);

export const productCollections = sqliteTable(
  "product_collections",
  {
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    collectionId: text("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (table) => [
    uniqueIndex("product_collections_product_collection_idx").on(
      table.productId,
      table.collectionId,
    ),
    index("product_collections_collection_id_idx").on(table.collectionId),
  ],
);

export const searchIndexJobs = sqliteTable(
  "search_index_jobs",
  {
    id: text("id").primaryKey(),
    jobType: text("job_type").notNull(),
    relatedProductId: text("related_product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    relatedVariantId: text("related_variant_id").references(() => variants.id, {
      onDelete: "set null",
    }),
    status: text("status").default("pending").notNull(),
    attemptCount: integer("attempt_count").default(0).notNull(),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("search_index_jobs_status_idx").on(table.status),
    index("search_index_jobs_related_product_id_idx").on(table.relatedProductId),
  ],
);

export const searchIndexJobsRelations = relations(searchIndexJobs, ({ one }) => ({
  product: one(products, {
    fields: [searchIndexJobs.relatedProductId],
    references: [products.id],
  }),
  variant: one(variants, {
    fields: [searchIndexJobs.relatedVariantId],
    references: [variants.id],
  }),
}));

export const paymentAttempts = sqliteTable(
  "payment_attempts",
  {
    id: text("id").primaryKey(),
    checkoutSessionId: text("checkout_session_id")
      .notNull()
      .references(() => checkoutSessions.id, { onDelete: "cascade" }),
    orderId: text("order_id").references(() => orders.id, { onDelete: "set null" }),
    provider: text("provider").notNull(),
    providerPaymentIntentId: text("provider_payment_intent_id").notNull(),
    providerClientSecret: text("provider_client_secret"),
    amount: integer("amount").notNull(),
    currency: text("currency").notNull(),
    status: text("status").default("requires_payment_method").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    failureCode: text("failure_code"),
    failureMessage: text("failure_message"),
    fraudStatus: text("fraud_status"),
    metadata: text("metadata", { mode: "json" }).$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("payment_attempts_checkout_session_id_idx").on(table.checkoutSessionId),
    index("payment_attempts_order_id_idx").on(table.orderId),
    uniqueIndex("payment_attempts_provider_intent_idx").on(
      table.provider,
      table.providerPaymentIntentId,
    ),
    uniqueIndex("payment_attempts_idempotency_key_idx").on(table.idempotencyKey),
    index("payment_attempts_status_created_at_idx").on(table.status, table.createdAt),
  ],
);

export const paymentEvents = sqliteTable(
  "payment_events",
  {
    id: text("id").primaryKey(),
    provider: text("provider").notNull(),
    providerEventId: text("provider_event_id").notNull(),
    eventType: text("event_type").notNull(),
    paymentAttemptId: text("payment_attempt_id").references(() => paymentAttempts.id, {
      onDelete: "set null",
    }),
    orderId: text("order_id").references(() => orders.id, { onDelete: "set null" }),
    payload: text("payload", { mode: "json" }).$type<Record<string, unknown>>(),
    processingStatus: text("processing_status").default("processed").notNull(),
    errorMessage: text("error_message"),
    processedAt: timestamp("processed_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("payment_events_provider_event_idx").on(table.provider, table.providerEventId),
    index("payment_events_payment_attempt_id_idx").on(table.paymentAttemptId),
    index("payment_events_order_id_idx").on(table.orderId),
    index("payment_events_status_created_at_idx").on(table.processingStatus, table.createdAt),
  ],
);

export const promotions = sqliteTable(
  "promotions",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    status: text("status").default("active").notNull(),
    discountType: text("discount_type").notNull(),
    discountValue: integer("discount_value").notNull(),
    currency: text("currency"),
    minimumSubtotal: integer("minimum_subtotal").default(0).notNull(),
    startsAt: timestamp("starts_at"),
    endsAt: timestamp("ends_at"),
    usageLimit: integer("usage_limit"),
    usageCount: integer("usage_count").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("promotions_status_idx").on(table.status),
    index("promotions_schedule_idx").on(table.startsAt, table.endsAt),
  ],
);

export const promotionCoupons = sqliteTable(
  "promotion_coupons",
  {
    id: text("id").primaryKey(),
    promotionId: text("promotion_id")
      .notNull()
      .references(() => promotions.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    status: text("status").default("active").notNull(),
    usageLimit: integer("usage_limit"),
    usageCount: integer("usage_count").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("promotion_coupons_code_idx").on(table.code),
    index("promotion_coupons_promotion_id_idx").on(table.promotionId),
    index("promotion_coupons_status_idx").on(table.status),
  ],
);

export const refunds = sqliteTable(
  "refunds",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    providerRefundId: text("provider_refund_id"),
    amount: integer("amount").notNull(),
    currency: text("currency").notNull(),
    status: text("status").default("succeeded").notNull(),
    reason: text("reason"),
    restock: boolean("restock").default(false).notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    metadata: text("metadata", { mode: "json" }).$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("refunds_order_id_idx").on(table.orderId),
    uniqueIndex("refunds_idempotency_key_idx").on(table.idempotencyKey),
    uniqueIndex("refunds_provider_refund_idx").on(table.provider, table.providerRefundId),
    index("refunds_status_created_at_idx").on(table.status, table.createdAt),
  ],
);

export const refundItems = sqliteTable(
  "refund_items",
  {
    id: text("id").primaryKey(),
    refundId: text("refund_id")
      .notNull()
      .references(() => refunds.id, { onDelete: "cascade" }),
    orderItemId: text("order_item_id")
      .notNull()
      .references(() => orderItems.id, { onDelete: "restrict" }),
    quantity: integer("quantity").notNull(),
    amount: integer("amount").notNull(),
    restock: boolean("restock").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("refund_items_refund_id_idx").on(table.refundId),
    index("refund_items_order_item_id_idx").on(table.orderItemId),
  ],
);

export const workerRuns = sqliteTable(
  "worker_runs",
  {
    id: text("id").primaryKey(),
    jobName: text("job_name").notNull(),
    status: text("status").default("running").notNull(),
    processedCount: integer("processed_count").default(0).notNull(),
    failedCount: integer("failed_count").default(0).notNull(),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at").defaultNow().notNull(),
    finishedAt: timestamp("finished_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("worker_runs_job_status_idx").on(table.jobName, table.status),
    index("worker_runs_started_at_idx").on(table.startedAt),
  ],
);

export const carts = sqliteTable(
  "carts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    status: text("status").default("active").notNull(),
    currency: text("currency").default("USD").notNull(),
    couponCode: text("coupon_code"),
    shippingAddress: text("shipping_address", { mode: "json" }).$type<{
      name?: string;
      line1?: string;
      line2?: string;
      city?: string;
      region?: string;
      postalCode?: string;
      country?: string;
      phone?: string;
    }>(),
    shippingMethod: text("shipping_method", { mode: "json" }).$type<{
      id?: string;
      name?: string;
      description?: string;
    }>(),
    subtotal: integer("subtotal").default(0).notNull(),
    discountTotal: integer("discount_total").default(0).notNull(),
    shippingTotal: integer("shipping_total").default(0).notNull(),
    taxTotal: integer("tax_total").default(0).notNull(),
    total: integer("total").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("carts_user_status_idx").on(table.userId, table.status),
    index("carts_status_updated_at_idx").on(table.status, table.updatedAt),
  ],
);

export const cartItems = sqliteTable(
  "cart_items",
  {
    id: text("id").primaryKey(),
    cartId: text("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    variantId: text("variant_id")
      .notNull()
      .references(() => variants.id, { onDelete: "restrict" }),
    quantity: integer("quantity").notNull(),
    unitPrice: integer("unit_price").notNull(),
    currency: text("currency").notNull(),
    productName: text("product_name").notNull(),
    productSlug: text("product_slug").notNull(),
    variantSku: text("variant_sku").notNull(),
    variantTitle: text("variant_title").notNull(),
    imageUrl: text("image_url"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("cart_items_cart_variant_idx").on(table.cartId, table.variantId),
    index("cart_items_cart_id_idx").on(table.cartId),
    index("cart_items_variant_id_idx").on(table.variantId),
  ],
);

export const checkoutSessions = sqliteTable(
  "checkout_sessions",
  {
    id: text("id").primaryKey(),
    cartId: text("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "restrict" }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    status: text("status").default("created").notNull(),
    currency: text("currency").notNull(),
    couponCode: text("coupon_code"),
    shippingAddress: text("shipping_address", { mode: "json" }).$type<{
      name?: string;
      line1?: string;
      line2?: string;
      city?: string;
      region?: string;
      postalCode?: string;
      country?: string;
      phone?: string;
    }>(),
    shippingMethod: text("shipping_method", { mode: "json" }).$type<{
      id?: string;
      name?: string;
      description?: string;
    }>(),
    subtotal: integer("subtotal").default(0).notNull(),
    discountTotal: integer("discount_total").default(0).notNull(),
    shippingTotal: integer("shipping_total").default(0).notNull(),
    taxTotal: integer("tax_total").default(0).notNull(),
    total: integer("total").default(0).notNull(),
    paymentProvider: text("payment_provider"),
    paymentIntentId: text("payment_intent_id"),
    paymentIdempotencyKey: text("payment_idempotency_key"),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("checkout_sessions_cart_id_idx").on(table.cartId),
    index("checkout_sessions_user_status_idx").on(table.userId, table.status),
    uniqueIndex("checkout_sessions_payment_idempotency_key_idx").on(table.paymentIdempotencyKey),
  ],
);

export const checkoutSessionItems = sqliteTable(
  "checkout_session_items",
  {
    id: text("id").primaryKey(),
    checkoutSessionId: text("checkout_session_id")
      .notNull()
      .references(() => checkoutSessions.id, { onDelete: "cascade" }),
    cartItemId: text("cart_item_id").references(() => cartItems.id, { onDelete: "set null" }),
    variantId: text("variant_id")
      .notNull()
      .references(() => variants.id, { onDelete: "restrict" }),
    reservationId: text("reservation_id").references(() => inventoryReservations.id, {
      onDelete: "set null",
    }),
    quantity: integer("quantity").notNull(),
    unitPrice: integer("unit_price").notNull(),
    currency: text("currency").notNull(),
    productName: text("product_name").notNull(),
    productSlug: text("product_slug").notNull(),
    variantSku: text("variant_sku").notNull(),
    variantTitle: text("variant_title").notNull(),
    imageUrl: text("image_url"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("checkout_session_items_checkout_session_id_idx").on(table.checkoutSessionId),
    index("checkout_session_items_variant_id_idx").on(table.variantId),
    index("checkout_session_items_reservation_id_idx").on(table.reservationId),
  ],
);

export const orders = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey(),
    orderNumber: text("order_number").notNull(),
    checkoutSessionId: text("checkout_session_id")
      .notNull()
      .references(() => checkoutSessions.id, { onDelete: "restrict" }),
    cartId: text("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "restrict" }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    customerId: text("customer_id").references(() => customers.id, { onDelete: "set null" }),
    status: text("status").default("paid").notNull(),
    paymentStatus: text("payment_status").default("paid").notNull(),
    fulfillmentStatus: text("fulfillment_status").default("unfulfilled").notNull(),
    currency: text("currency").notNull(),
    couponCode: text("coupon_code"),
    shippingAddress: text("shipping_address", { mode: "json" }).$type<{
      name?: string;
      line1?: string;
      line2?: string;
      city?: string;
      region?: string;
      postalCode?: string;
      country?: string;
      phone?: string;
    }>(),
    billingAddress: text("billing_address", { mode: "json" }).$type<{
      name?: string;
      line1?: string;
      line2?: string;
      city?: string;
      region?: string;
      postalCode?: string;
      country?: string;
      phone?: string;
    }>(),
    shippingMethod: text("shipping_method", { mode: "json" }).$type<{
      id?: string;
      name?: string;
      description?: string;
    }>(),
    subtotal: integer("subtotal").default(0).notNull(),
    discountTotal: integer("discount_total").default(0).notNull(),
    shippingTotal: integer("shipping_total").default(0).notNull(),
    taxTotal: integer("tax_total").default(0).notNull(),
    total: integer("total").default(0).notNull(),
    paymentProvider: text("payment_provider"),
    paymentIntentId: text("payment_intent_id"),
    paymentIdempotencyKey: text("payment_idempotency_key"),
    placedAt: timestamp("placed_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("orders_order_number_idx").on(table.orderNumber),
    uniqueIndex("orders_checkout_session_id_idx").on(table.checkoutSessionId),
    uniqueIndex("orders_payment_idempotency_key_idx").on(table.paymentIdempotencyKey),
    index("orders_user_created_at_idx").on(table.userId, table.createdAt),
    index("orders_customer_created_at_idx").on(table.customerId, table.createdAt),
    index("orders_status_created_at_idx").on(table.status, table.createdAt),
  ],
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    checkoutSessionItemId: text("checkout_session_item_id").references(
      () => checkoutSessionItems.id,
      { onDelete: "set null" },
    ),
    variantId: text("variant_id")
      .notNull()
      .references(() => variants.id, { onDelete: "restrict" }),
    reservationId: text("reservation_id").references(() => inventoryReservations.id, {
      onDelete: "set null",
    }),
    quantity: integer("quantity").notNull(),
    unitPrice: integer("unit_price").notNull(),
    currency: text("currency").notNull(),
    productName: text("product_name").notNull(),
    productSlug: text("product_slug").notNull(),
    variantSku: text("variant_sku").notNull(),
    variantTitle: text("variant_title").notNull(),
    imageUrl: text("image_url"),
    quantityFulfilled: integer("quantity_fulfilled").default(0).notNull(),
    quantityRefunded: integer("quantity_refunded").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("order_items_order_id_idx").on(table.orderId),
    index("order_items_variant_id_idx").on(table.variantId),
    index("order_items_reservation_id_idx").on(table.reservationId),
  ],
);

export const fulfillments = sqliteTable(
  "fulfillments",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    status: text("status").default("shipped").notNull(),
    carrier: text("carrier"),
    trackingNumber: text("tracking_number"),
    trackingUrl: text("tracking_url"),
    shippedAt: timestamp("shipped_at").defaultNow().notNull(),
    cancelledAt: timestamp("cancelled_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("fulfillments_order_id_created_at_idx").on(table.orderId, table.createdAt),
    index("fulfillments_status_created_at_idx").on(table.status, table.createdAt),
  ],
);

export const fulfillmentItems = sqliteTable(
  "fulfillment_items",
  {
    id: text("id").primaryKey(),
    fulfillmentId: text("fulfillment_id")
      .notNull()
      .references(() => fulfillments.id, { onDelete: "cascade" }),
    orderItemId: text("order_item_id")
      .notNull()
      .references(() => orderItems.id, { onDelete: "restrict" }),
    quantity: integer("quantity").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("fulfillment_items_fulfillment_id_idx").on(table.fulfillmentId),
    index("fulfillment_items_order_item_id_idx").on(table.orderItemId),
  ],
);

export const orderEvents = sqliteTable(
  "order_events",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    actorId: text("actor_id"),
    metadata: text("metadata", { mode: "json" }).$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("order_events_order_id_created_at_idx").on(table.orderId, table.createdAt)],
);

export const productsRelations = relations(products, ({ one, many }) => ({
  productType: one(productTypes, {
    fields: [products.productTypeId],
    references: [productTypes.id],
  }),
  media: many(productMedia),
  variants: many(variants),
  productAttributes: many(productAttributes),
  attributeValues: many(productAttributeValues),
  productCategories: many(productCategories),
  productCollections: many(productCollections),
}));

export const productMediaRelations = relations(productMedia, ({ one }) => ({
  product: one(products, {
    fields: [productMedia.productId],
    references: [products.id],
  }),
}));

export const wishlistsRelations = relations(wishlists, ({ one, many }) => ({
  user: one(user, {
    fields: [wishlists.userId],
    references: [user.id],
  }),
  customer: one(customers, {
    fields: [wishlists.customerId],
    references: [customers.id],
  }),
  items: many(wishlistItems),
}));

export const wishlistItemsRelations = relations(wishlistItems, ({ one }) => ({
  wishlist: one(wishlists, {
    fields: [wishlistItems.wishlistId],
    references: [wishlists.id],
  }),
  product: one(products, {
    fields: [wishlistItems.productId],
    references: [products.id],
  }),
  variant: one(variants, {
    fields: [wishlistItems.variantId],
    references: [variants.id],
  }),
}));

export const attributesRelations = relations(attributes, ({ many }) => ({
  options: many(attributeOptions),
  productTypeAttributes: many(productTypeAttributes),
  productAttributes: many(productAttributes),
  productAttributeValues: many(productAttributeValues),
  variantAttributeValues: many(variantAttributeValues),
  variantAttributeOverrides: many(variantAttributeOverrides),
}));

export const attributeOptionsRelations = relations(attributeOptions, ({ one, many }) => ({
  attribute: one(attributes, {
    fields: [attributeOptions.attributeId],
    references: [attributes.id],
  }),
  variantAttributeValues: many(variantAttributeValues),
  productAttributeValues: many(productAttributeValues),
  variantAttributeOverrides: many(variantAttributeOverrides),
}));

export const productTypesRelations = relations(productTypes, ({ many }) => ({
  productTypeAttributes: many(productTypeAttributes),
}));

export const productTypeAttributesRelations = relations(productTypeAttributes, ({ one }) => ({
  productType: one(productTypes, {
    fields: [productTypeAttributes.productTypeId],
    references: [productTypes.id],
  }),
  attribute: one(attributes, {
    fields: [productTypeAttributes.attributeId],
    references: [attributes.id],
  }),
}));

export const productAttributesRelations = relations(productAttributes, ({ one }) => ({
  product: one(products, {
    fields: [productAttributes.productId],
    references: [products.id],
  }),
  attribute: one(attributes, {
    fields: [productAttributes.attributeId],
    references: [attributes.id],
  }),
}));

export const productAttributeValuesRelations = relations(productAttributeValues, ({ one }) => ({
  product: one(products, {
    fields: [productAttributeValues.productId],
    references: [products.id],
  }),
  attribute: one(attributes, {
    fields: [productAttributeValues.attributeId],
    references: [attributes.id],
  }),
  option: one(attributeOptions, {
    fields: [productAttributeValues.optionId],
    references: [attributeOptions.id],
  }),
}));

export const variantsRelations = relations(variants, ({ one, many }) => ({
  product: one(products, {
    fields: [variants.productId],
    references: [products.id],
  }),
  attributeValues: many(variantAttributeValues),
  attributeOverrides: many(variantAttributeOverrides),
  cartItems: many(cartItems),
  inventory: one(variantInventory, {
    fields: [variants.id],
    references: [variantInventory.variantId],
  }),
}));

export const variantAttributeValuesRelations = relations(variantAttributeValues, ({ one }) => ({
  variant: one(variants, {
    fields: [variantAttributeValues.variantId],
    references: [variants.id],
  }),
  attribute: one(attributes, {
    fields: [variantAttributeValues.attributeId],
    references: [attributes.id],
  }),
  option: one(attributeOptions, {
    fields: [variantAttributeValues.optionId],
    references: [attributeOptions.id],
  }),
}));

export const variantAttributeOverridesRelations = relations(variantAttributeOverrides, ({ one }) => ({
  variant: one(variants, {
    fields: [variantAttributeOverrides.variantId],
    references: [variants.id],
  }),
  attribute: one(attributes, {
    fields: [variantAttributeOverrides.attributeId],
    references: [attributes.id],
  }),
  option: one(attributeOptions, {
    fields: [variantAttributeOverrides.optionId],
    references: [attributeOptions.id],
  }),
}));

export const variantInventoryRelations = relations(variantInventory, ({ one }) => ({
  variant: one(variants, {
    fields: [variantInventory.variantId],
    references: [variants.id],
  }),
}));

export const inventoryReservationsRelations = relations(inventoryReservations, ({ one }) => ({
  variant: one(variants, {
    fields: [inventoryReservations.variantId],
    references: [variants.id],
  }),
  order: one(orders, {
    fields: [inventoryReservations.orderId],
    references: [orders.id],
  }),
}));

export const inventoryAdjustmentsRelations = relations(inventoryAdjustments, ({ one }) => ({
  variant: one(variants, {
    fields: [inventoryAdjustments.variantId],
    references: [variants.id],
  }),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
  }),
  productCategories: many(productCategories),
}));

export const productCategoriesRelations = relations(productCategories, ({ one }) => ({
  product: one(products, {
    fields: [productCategories.productId],
    references: [products.id],
  }),
  category: one(categories, {
    fields: [productCategories.categoryId],
    references: [categories.id],
  }),
}));

export const collectionsRelations = relations(collections, ({ many }) => ({
  productCollections: many(productCollections),
}));

export const productCollectionsRelations = relations(productCollections, ({ one }) => ({
  product: one(products, {
    fields: [productCollections.productId],
    references: [products.id],
  }),
  collection: one(collections, {
    fields: [productCollections.collectionId],
    references: [collections.id],
  }),
}));

export const cartsRelations = relations(carts, ({ one, many }) => ({
  user: one(user, {
    fields: [carts.userId],
    references: [user.id],
  }),
  items: many(cartItems),
  checkoutSessions: many(checkoutSessions),
}));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  cart: one(carts, {
    fields: [cartItems.cartId],
    references: [carts.id],
  }),
  variant: one(variants, {
    fields: [cartItems.variantId],
    references: [variants.id],
  }),
}));

export const checkoutSessionsRelations = relations(checkoutSessions, ({ one, many }) => ({
  cart: one(carts, {
    fields: [checkoutSessions.cartId],
    references: [carts.id],
  }),
  user: one(user, {
    fields: [checkoutSessions.userId],
    references: [user.id],
  }),
  items: many(checkoutSessionItems),
  order: one(orders, {
    fields: [checkoutSessions.id],
    references: [orders.checkoutSessionId],
  }),
}));

export const checkoutSessionItemsRelations = relations(checkoutSessionItems, ({ one }) => ({
  checkoutSession: one(checkoutSessions, {
    fields: [checkoutSessionItems.checkoutSessionId],
    references: [checkoutSessions.id],
  }),
  variant: one(variants, {
    fields: [checkoutSessionItems.variantId],
    references: [variants.id],
  }),
  reservation: one(inventoryReservations, {
    fields: [checkoutSessionItems.reservationId],
    references: [inventoryReservations.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  checkoutSession: one(checkoutSessions, {
    fields: [orders.checkoutSessionId],
    references: [checkoutSessions.id],
  }),
  cart: one(carts, {
    fields: [orders.cartId],
    references: [carts.id],
  }),
  user: one(user, {
    fields: [orders.userId],
    references: [user.id],
  }),
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id],
  }),
  items: many(orderItems),
  fulfillments: many(fulfillments),
  events: many(orderEvents),
}));

export const orderItemsRelations = relations(orderItems, ({ one, many }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  checkoutSessionItem: one(checkoutSessionItems, {
    fields: [orderItems.checkoutSessionItemId],
    references: [checkoutSessionItems.id],
  }),
  variant: one(variants, {
    fields: [orderItems.variantId],
    references: [variants.id],
  }),
  reservation: one(inventoryReservations, {
    fields: [orderItems.reservationId],
    references: [inventoryReservations.id],
  }),
  fulfillmentItems: many(fulfillmentItems),
}));

export const fulfillmentsRelations = relations(fulfillments, ({ one, many }) => ({
  order: one(orders, {
    fields: [fulfillments.orderId],
    references: [orders.id],
  }),
  items: many(fulfillmentItems),
}));

export const fulfillmentItemsRelations = relations(fulfillmentItems, ({ one }) => ({
  fulfillment: one(fulfillments, {
    fields: [fulfillmentItems.fulfillmentId],
    references: [fulfillments.id],
  }),
  orderItem: one(orderItems, {
    fields: [fulfillmentItems.orderItemId],
    references: [orderItems.id],
  }),
}));

export const orderEventsRelations = relations(orderEvents, ({ one }) => ({
  order: one(orders, {
    fields: [orderEvents.orderId],
    references: [orders.id],
  }),
}));

export const paymentAttemptsRelations = relations(paymentAttempts, ({ one, many }) => ({
  checkoutSession: one(checkoutSessions, {
    fields: [paymentAttempts.checkoutSessionId],
    references: [checkoutSessions.id],
  }),
  order: one(orders, {
    fields: [paymentAttempts.orderId],
    references: [orders.id],
  }),
  events: many(paymentEvents),
}));

export const paymentEventsRelations = relations(paymentEvents, ({ one }) => ({
  paymentAttempt: one(paymentAttempts, {
    fields: [paymentEvents.paymentAttemptId],
    references: [paymentAttempts.id],
  }),
  order: one(orders, {
    fields: [paymentEvents.orderId],
    references: [orders.id],
  }),
}));

export const promotionsRelations = relations(promotions, ({ many }) => ({
  coupons: many(promotionCoupons),
}));

export const promotionCouponsRelations = relations(promotionCoupons, ({ one }) => ({
  promotion: one(promotions, {
    fields: [promotionCoupons.promotionId],
    references: [promotions.id],
  }),
}));

export const refundsRelations = relations(refunds, ({ one, many }) => ({
  order: one(orders, {
    fields: [refunds.orderId],
    references: [orders.id],
  }),
  items: many(refundItems),
}));

export const refundItemsRelations = relations(refundItems, ({ one }) => ({
  refund: one(refunds, {
    fields: [refundItems.refundId],
    references: [refunds.id],
  }),
  orderItem: one(orderItems, {
    fields: [refundItems.orderItemId],
    references: [orderItems.id],
  }),
}));
