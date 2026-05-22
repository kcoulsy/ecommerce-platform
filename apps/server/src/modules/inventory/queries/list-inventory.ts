import { db } from "@ecommerce-platform/db";
import { products, variantInventory, variants } from "@ecommerce-platform/db/schema";
import { and, asc, eq, gt, or, sql } from "drizzle-orm";
import { decodeCursor, pageInfoFor } from "../../../lib/pagination";
import type { listInventoryQuerySchema } from "../schemas";
import type { InventoryView } from "../types";
import type { z } from "zod";

type ListInventoryInput = z.infer<typeof listInventoryQuerySchema>;

export async function listInventory(input: ListInventoryInput) {
  const cursor = decodeCursor(input.cursor);
  const conditions = [];

  if (cursor) {
    conditions.push(
      or(
        gt(variantInventory.updatedAt, cursor.createdAt),
        and(
          eq(variantInventory.updatedAt, cursor.createdAt),
          gt(variantInventory.variantId, cursor.id),
        ),
      ),
    );
  }

  if (input.lowStock) {
    conditions.push(
      sql`${variantInventory.quantityOnHand} - ${variantInventory.quantityReserved} <= ${variantInventory.lowStockThreshold}`,
    );
  }

  const rows = await db
    .select({
      inventory: variantInventory,
      variant: variants,
      product: products,
    })
    .from(variantInventory)
    .innerJoin(variants, eq(variants.id, variantInventory.variantId))
    .innerJoin(products, eq(products.id, variants.productId))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(variantInventory.updatedAt), asc(variantInventory.variantId))
    .limit(input.limit + 1);

  const result = pageInfoFor(
    rows.map((row) => ({
      ...row,
      id: row.inventory.variantId,
      createdAt: row.inventory.updatedAt,
    })),
    input.limit,
  );

  return {
    data: result.data.map(({ id: _id, createdAt: _createdAt, ...row }) => row as InventoryView),
    pageInfo: result.pageInfo,
  };
}
