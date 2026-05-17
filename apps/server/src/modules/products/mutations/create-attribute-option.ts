import { db } from "@ecommerce-platform/db";
import { attributeOptions } from "@ecommerce-platform/db/schema";
import type { upsertAttributeOptionSchema } from "../routes/schemas";
import { assertAttributeExists, createId, ensureAttributeOptionSlugAvailable } from "./helpers";
import type { z } from "zod";

type UpsertAttributeOptionInput = z.infer<typeof upsertAttributeOptionSchema>;

export async function createAttributeOption(
  attributeId: string,
  input: UpsertAttributeOptionInput,
) {
  await assertAttributeExists(attributeId);
  await ensureAttributeOptionSlugAvailable(attributeId, input.slug);

  const [option] = await db
    .insert(attributeOptions)
    .values({ id: createId("opt"), attributeId, ...input })
    .returning();

  return option!;
}
