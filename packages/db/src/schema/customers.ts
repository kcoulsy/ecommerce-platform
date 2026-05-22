import { relations } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { user } from "./auth";

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });
const boolean = (name: string) => integer(name, { mode: "boolean" });

export const customers = sqliteTable(
  "customers",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    phone: text("phone"),
    status: text("status").default("active").notNull(),
    acceptsMarketingEmail: boolean("accepts_marketing_email").default(false).notNull(),
    acceptsMarketingSms: boolean("accepts_marketing_sms").default(false).notNull(),
    marketingConsentAt: timestamp("marketing_consent_at"),
    marketingConsentSource: text("marketing_consent_source"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("customers_user_id_idx").on(table.userId),
    index("customers_status_created_at_idx").on(table.status, table.createdAt),
  ],
);

export const customerAddresses = sqliteTable(
  "customer_addresses",
  {
    id: text("id").primaryKey(),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    type: text("type").default("shipping").notNull(),
    fullName: text("full_name").notNull(),
    company: text("company"),
    phone: text("phone"),
    line1: text("line1").notNull(),
    line2: text("line2"),
    city: text("city").notNull(),
    region: text("region"),
    postalCode: text("postal_code"),
    countryCode: text("country_code").notNull(),
    isDefaultShipping: boolean("is_default_shipping").default(false).notNull(),
    isDefaultBilling: boolean("is_default_billing").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index("customer_addresses_customer_id_idx").on(table.customerId),
    index("customer_addresses_customer_type_idx").on(table.customerId, table.type),
  ],
);

export const customersRelations = relations(customers, ({ one, many }) => ({
  user: one(user, {
    fields: [customers.userId],
    references: [user.id],
  }),
  addresses: many(customerAddresses),
}));

export const customerAddressesRelations = relations(customerAddresses, ({ one }) => ({
  customer: one(customers, {
    fields: [customerAddresses.customerId],
    references: [customers.id],
  }),
}));
