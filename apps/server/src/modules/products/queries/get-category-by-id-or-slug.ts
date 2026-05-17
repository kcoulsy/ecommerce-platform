import { db } from "@ecommerce-platform/db";
import { categories } from "@ecommerce-platform/db/schema";
import { and, eq, or } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";

export async function getCategoryByIdOrSlug(
  idOrSlug: string,
  options: { storefrontOnly?: boolean } = {},
) {
  const conditions = [or(eq(categories.id, idOrSlug), eq(categories.slug, idOrSlug))];

  if (options.storefrontOnly) {
    conditions.push(eq(categories.active, true));
  }

  const [category] = await db
    .select()
    .from(categories)
    .where(and(...conditions))
    .limit(1);

  if (!category) {
    throw notFound("CATEGORY_NOT_FOUND", "Category not found");
  }

  return category;
}
