import { db } from "@ecommerce-platform/db";
import { products, variants } from "@ecommerce-platform/db/schema";
import { eq, inArray } from "drizzle-orm";
import type { ProductKind } from "./product-metadata";

export type CartLinePricingContext = {
  variantId: string;
  unitPrice: number;
  quantity: number;
  kind: ProductKind;
  requiresShipping: boolean;
  trackInventory: boolean;
};

export async function loadCartLinePricingContext(
  items: { variantId: string; unitPrice: number; quantity: number }[],
): Promise<CartLinePricingContext[]> {
  if (items.length === 0) {
    return [];
  }

  const variantIds = items.map((item) => item.variantId);
  const rows = await db
    .select({
      variantId: variants.id,
      kind: products.kind,
      requiresShipping: products.requiresShipping,
      trackInventory: products.trackInventory,
    })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(inArray(variants.id, variantIds));

  const byVariantId = new Map(rows.map((row) => [row.variantId, row]));

  return items.map((item) => {
    const meta = byVariantId.get(item.variantId);

    return {
      variantId: item.variantId,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      kind: (meta?.kind ?? "physical") as ProductKind,
      requiresShipping: meta?.requiresShipping ?? true,
      trackInventory: meta?.trackInventory ?? true,
    };
  });
}
