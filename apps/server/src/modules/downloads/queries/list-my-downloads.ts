import { db } from "@ecommerce-platform/db";
import {
  digitalAssets,
  orderEntitlements,
  orderItems,
  orders,
  products,
  variants,
} from "@ecommerce-platform/db/schema";
import { and, desc, eq } from "drizzle-orm";

type ListMyDownloadsInput = {
  userId: string;
  orderId?: string;
};

export async function listMyDownloads(input: ListMyDownloadsInput) {
  const conditions = [eq(orderEntitlements.userId, input.userId)];

  if (input.orderId) {
    conditions.push(eq(orderEntitlements.orderId, input.orderId));
  }

  const rows = await db
    .select({
      entitlement: orderEntitlements,
      asset: digitalAssets,
      order: orders,
      orderItem: orderItems,
      variant: variants,
      product: products,
    })
    .from(orderEntitlements)
    .innerJoin(digitalAssets, eq(digitalAssets.id, orderEntitlements.digitalAssetId))
    .innerJoin(orders, eq(orders.id, orderEntitlements.orderId))
    .innerJoin(orderItems, eq(orderItems.id, orderEntitlements.orderItemId))
    .innerJoin(variants, eq(variants.id, orderItems.variantId))
    .innerJoin(products, eq(products.id, variants.productId))
    .where(and(...conditions))
    .orderBy(desc(orderEntitlements.createdAt));

  return rows;
}
