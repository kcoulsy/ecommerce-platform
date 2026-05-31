import { afterAll } from "bun:test";
import { Database } from "bun:sqlite";
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

const databaseDirectory = resolve(tmpdir(), "ecommerce-platform-tests");
const storageDirectory = resolve(databaseDirectory, "storage");
export const databasePath = resolve(
  databaseDirectory,
  `ecommerce-product-routes-${crypto.randomUUID()}.sqlite`,
);

if (!existsSync(databaseDirectory)) {
  mkdirSync(databaseDirectory, { recursive: true });
}

process.env.DATABASE_URL = `file:${databasePath}`;
process.env.BETTER_AUTH_SECRET = "test-secret-with-at-least-thirty-two-chars";
process.env.BETTER_AUTH_URL = "http://localhost:3000";
process.env.CORS_ORIGIN = "http://localhost:3001";
process.env.CORS_ORIGINS = "http://localhost:3001,http://localhost:3002";
process.env.INTERNAL_PAYMENT_SECRET = "test-internal-payment-secret";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
process.env.WORKER_POLL_INTERVAL_MS = "1000";
process.env.CART_ABANDON_AFTER_MINUTES = "60";
process.env.NODE_ENV = "test";
process.env.MEDIA_STORAGE_DRIVER = "local";
process.env.MEDIA_LOCAL_DIR = storageDirectory;

function migrateDatabase() {
  const sqlite = new Database(databasePath);
  sqlite.exec("PRAGMA foreign_keys = ON");

  const migrationsDirectory = resolve(import.meta.dir, "../../../../packages/db/src/migrations");
  const migrationFiles = readdirSync(migrationsDirectory)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const migrationFile of migrationFiles) {
    const migrationSql = readFileSync(resolve(migrationsDirectory, migrationFile), "utf8")
      .split("--> statement-breakpoint")
      .map((statement) => statement.trim())
      .filter(Boolean)
      .join(";\n");

    sqlite.exec(migrationSql);
  }

  sqlite.close();
}

if (existsSync(databasePath)) {
  unlinkSync(databasePath);
}

migrateDatabase();

export const { db } = await import("@ecommerce-platform/db");
export const schema = await import("@ecommerce-platform/db/schema");
export const { default: app } = await import("../index");

async function seedUsers() {
  await db.insert(schema.user).values([
    {
      id: "admin-user",
      name: "Admin User",
      email: "admin@example.com",
      emailVerified: true,
      role: "admin",
    },
    {
      id: "customer-user",
      name: "Customer User",
      email: "customer@example.com",
      emailVerified: true,
      role: "customer",
    },
  ]);
}

async function clearDatabase() {
  await db.delete(schema.contentBlocks);
  await db.delete(schema.contentPages);
  await db.delete(schema.mediaAssetFiles);
  await db.delete(schema.mediaAssets);
  await db.delete(schema.orderEvents);
  await db.delete(schema.refundItems);
  await db.delete(schema.refunds);
  await db.delete(schema.paymentEvents);
  await db.delete(schema.paymentAttempts);
  await db.delete(schema.fulfillmentItems);
  await db.delete(schema.fulfillments);
  await db.delete(schema.orderItems);
  await db.delete(schema.orders);
  await db.delete(schema.checkoutSessionItems);
  await db.delete(schema.checkoutSessions);
  await db.delete(schema.cartItems);
  await db.delete(schema.carts);
  await db.delete(schema.banners);
  await db.delete(schema.navigationLinks);
  await db.delete(schema.navigationGroups);
  await db.delete(schema.navigationMenus);
  await db.delete(schema.wishlistItems);
  await db.delete(schema.wishlists);
  await db.delete(schema.inventoryAdjustments);
  await db.delete(schema.inventoryReservations);
  await db.delete(schema.customerAddresses);
  await db.delete(schema.customers);
  await db.delete(schema.marketingContacts);
  await db.delete(schema.orderEntitlements);
  await db.delete(schema.digitalAssets);
  await db.delete(schema.bundleComponents);
  await db.delete(schema.variantPrices);
  await db.delete(schema.variantAttributeOverrides);
  await db.delete(schema.variantAttributeValues);
  await db.delete(schema.variantInventory);
  await db.delete(schema.variants);
  await db.delete(schema.productMedia);
  await db.delete(schema.productAttributeValues);
  await db.delete(schema.productAttributes);
  await db.delete(schema.productTypeAttributes);
  await db.delete(schema.productCategories);
  await db.delete(schema.productCollections);
  await db.delete(schema.searchIndexJobs);
  await db.delete(schema.promotionCoupons);
  await db.delete(schema.promotions);
  await db.delete(schema.workerRuns);
  await db.delete(schema.products);
  await db.delete(schema.attributeOptions);
  await db.delete(schema.attributes);
  await db.delete(schema.productTypes);
  await db.delete(schema.categories);
  await db.delete(schema.collections);
  await db.delete(schema.session);
  await db.delete(schema.account);
  await db.delete(schema.verification);
  await db.delete(schema.user);
}

export async function resetTestDatabase() {
  await clearDatabase();
  await seedUsers();
}

afterAll(() => {
  try {
    if (existsSync(databasePath)) {
      unlinkSync(databasePath);
    }
  } catch {
    // The Drizzle SQLite handle may still be closing on Windows.
  }
});
