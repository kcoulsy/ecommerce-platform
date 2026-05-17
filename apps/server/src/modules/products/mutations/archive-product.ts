import { db } from "@ecommerce-platform/db";
import { products } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import { getProductByIdOrSlug } from "../queries/get-product-by-id-or-slug";
import { createSearchJob } from "./helpers";

export async function archiveProduct(productId: string) {
  const [product] = await db
    .update(products)
    .set({ status: "archived" })
    .where(eq(products.id, productId))
    .returning();

  if (!product) {
    throw notFound("PRODUCT_NOT_FOUND", "Product not found");
  }

  await createSearchJob({
    jobType: "remove_product",
    relatedProductId: productId,
  });

  return getProductByIdOrSlug(productId);
}
