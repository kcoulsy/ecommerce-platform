import { db } from "@ecommerce-platform/db";
import { categories } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { upsertCategorySchema } from "../routes/schemas";
import { createSearchJob, ensureCategorySlugAvailable } from "./helpers";
import type { z } from "zod";

type UpsertCategoryInput = z.infer<typeof upsertCategorySchema>;

export async function updateCategory(categoryId: string, input: UpsertCategoryInput) {
  await ensureCategorySlugAvailable(input.slug, categoryId);

  const [category] = await db
    .update(categories)
    .set(input)
    .where(eq(categories.id, categoryId))
    .returning();

  if (!category) {
    throw notFound("CATEGORY_NOT_FOUND", "Category not found");
  }

  await createSearchJob({
    jobType: "product_reindex",
  });

  return category;
}
