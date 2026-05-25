import { relations } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { user } from "./auth";

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });
const boolean = (name: string) => integer(name, { mode: "boolean" });

export const marketingContacts = sqliteTable(
  "marketing_contacts",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    normalizedEmail: text("normalized_email").notNull(),
    name: text("name"),
    phone: text("phone"),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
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
    uniqueIndex("marketing_contacts_normalized_email_idx").on(table.normalizedEmail),
    index("marketing_contacts_user_id_idx").on(table.userId),
    index("marketing_contacts_created_at_idx").on(table.createdAt),
  ],
);

export const marketingContactsRelations = relations(marketingContacts, ({ one }) => ({
  user: one(user, {
    fields: [marketingContacts.userId],
    references: [user.id],
  }),
}));
