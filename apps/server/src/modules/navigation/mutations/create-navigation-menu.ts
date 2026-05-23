import { db } from "@ecommerce-platform/db";
import { navigationMenus } from "@ecommerce-platform/db/schema";
import type { createNavigationMenuSchema } from "../schemas";
import { createId, ensureNavigationHandleAvailable } from "./helpers";
import type { z } from "zod";

type CreateNavigationMenuInput = z.infer<typeof createNavigationMenuSchema>;

export async function createNavigationMenu(input: CreateNavigationMenuInput) {
  await ensureNavigationHandleAvailable(input.handle);

  const [menu] = await db
    .insert(navigationMenus)
    .values({ id: createId("nav"), ...input })
    .returning();

  return menu!;
}
