import { db } from "@ecommerce-platform/db";
import { navigationMenus } from "@ecommerce-platform/db/schema";
import { asc } from "drizzle-orm";
import { hydrateNavigationMenu } from "./get-navigation-menu";

export async function listNavigationMenus() {
  const menus = await db
    .select()
    .from(navigationMenus)
    .orderBy(asc(navigationMenus.location), asc(navigationMenus.handle));

  return Promise.all(menus.map((menu) => hydrateNavigationMenu(menu)));
}
