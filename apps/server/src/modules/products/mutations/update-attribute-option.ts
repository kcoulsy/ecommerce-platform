import { db } from "@ecommerce-platform/db";
import { attributeOptions } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { upsertAttributeOptionSchema } from "../routes/schemas";
import { ensureAttributeOptionSlugAvailable } from "./helpers";
import type { z } from "zod";

type UpsertAttributeOptionInput = z.infer<typeof upsertAttributeOptionSchema>;

export async function updateAttributeOption(optionId: string, input: UpsertAttributeOptionInput) {
  const [existing] = await db
    .select()
    .from(attributeOptions)
    .where(eq(attributeOptions.id, optionId))
    .limit(1);

  if (!existing) {
    throw notFound("ATTRIBUTE_OPTION_NOT_FOUND", "Attribute option not found");
  }

  await ensureAttributeOptionSlugAvailable(existing.attributeId, input.slug, optionId);

  const [option] = await db
    .update(attributeOptions)
    .set(input)
    .where(eq(attributeOptions.id, optionId))
    .returning();

  return option!;
}
