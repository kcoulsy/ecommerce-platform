import { db } from "@ecommerce-platform/db";
import { attributes } from "@ecommerce-platform/db/schema";
import type { upsertAttributeSchema } from "../routes/schemas";
import { createId, ensureAttributeSlugAvailable } from "./helpers";
import type { z } from "zod";

type UpsertAttributeInput = z.infer<typeof upsertAttributeSchema>;

export async function createAttribute(input: UpsertAttributeInput) {
  await ensureAttributeSlugAvailable(input.slug);

  const [attribute] = await db
    .insert(attributes)
    .values({ id: createId("attr"), ...input })
    .returning();

  return attribute!;
}
