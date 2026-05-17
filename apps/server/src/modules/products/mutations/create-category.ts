import { db } from "@ecommerce-platform/db";
import { categories } from "@ecommerce-platform/db/schema";
import type { upsertCategorySchema } from "../routes/schemas";
import { createId, ensureCategorySlugAvailable } from "./helpers";
import type { z } from "zod";

type UpsertCategoryInput = z.infer<typeof upsertCategorySchema>;

export async function createCategory(input: UpsertCategoryInput) {
  await ensureCategorySlugAvailable(input.slug);

  const [category] = await db
    .insert(categories)
    .values({ id: createId("cat"), ...input })
    .returning();

  return category!;
}
