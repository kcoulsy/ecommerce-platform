import { db } from "@ecommerce-platform/db";
import { attributes } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { upsertAttributeSchema } from "../routes/schemas";
import { ensureAttributeSlugAvailable } from "./helpers";
import type { z } from "zod";

type UpsertAttributeInput = z.infer<typeof upsertAttributeSchema>;

export async function updateAttribute(attributeId: string, input: UpsertAttributeInput) {
  await ensureAttributeSlugAvailable(input.slug, attributeId);

  const [attribute] = await db
    .update(attributes)
    .set(input)
    .where(eq(attributes.id, attributeId))
    .returning();

  if (!attribute) {
    throw notFound("ATTRIBUTE_NOT_FOUND", "Attribute not found");
  }

  return attribute;
}
