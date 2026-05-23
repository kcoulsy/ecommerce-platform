import { db } from "@ecommerce-platform/db";
import { navigationMenus } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import type { updateNavigationMenuSchema } from "../schemas";
import { getNavigationMenuById } from "../queries/get-navigation-menu";
import { ensureNavigationHandleAvailable } from "./helpers";
import type { z } from "zod";

type UpdateNavigationMenuInput = z.infer<typeof updateNavigationMenuSchema>;

export async function updateNavigationMenu(menuId: string, input: UpdateNavigationMenuInput) {
  if (input.handle !== undefined) {
    await ensureNavigationHandleAvailable(input.handle, menuId);
  }

  await db
    .update(navigationMenus)
    .set({
      ...(input.handle !== undefined ? { handle: input.handle } : {}),
      ...(input.location !== undefined ? { location: input.location } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.active !== undefined ? { active: input.active } : {}),
    })
    .where(eq(navigationMenus.id, menuId));

  return getNavigationMenuById(menuId);
}
