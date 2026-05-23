import { db } from "@ecommerce-platform/db";
import { customers, orders, products, variantInventory } from "@ecommerce-platform/db/schema";
import { sql } from "drizzle-orm";

export async function getAdminStats() {
  const [productsResult] = await db.select({ count: sql<number>`count(*)` }).from(products);
  const [ordersResult] = await db.select({ count: sql<number>`count(*)` }).from(orders);
  const [customersResult] = await db.select({ count: sql<number>`count(*)` }).from(customers);
  const [lowStockResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(variantInventory)
    .where(sql`${variantInventory.quantityOnHand} <= ${variantInventory.lowStockThreshold}`);

  return {
    products: productsResult?.count ?? 0,
    orders: ordersResult?.count ?? 0,
    customers: customersResult?.count ?? 0,
    lowStock: lowStockResult?.count ?? 0,
  };
}
