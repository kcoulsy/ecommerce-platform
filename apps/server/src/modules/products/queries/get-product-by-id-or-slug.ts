import { db } from "@ecommerce-platform/db";
import { products } from "@ecommerce-platform/db/schema";
import { and, eq, or } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import { hydrateProduct } from "./hydrate-product";

export async function getProductByIdOrSlug(
  idOrSlug: string,
  options: { storefrontOnly?: boolean } = {},
) {
  const conditions = [or(eq(products.id, idOrSlug), eq(products.slug, idOrSlug))];

  if (options.storefrontOnly) {
    conditions.push(eq(products.status, "active"));
  }

  const [product] = await db
    .select()
    .from(products)
    .where(and(...conditions))
    .limit(1);

  if (!product) {
    throw notFound("PRODUCT_NOT_FOUND", "Product not found");
  }

  return hydrateProduct(product, {
    includeInactiveVariants: !options.storefrontOnly,
  });
}
