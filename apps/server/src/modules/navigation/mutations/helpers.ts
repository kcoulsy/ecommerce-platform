import { db } from "@ecommerce-platform/db";
import { categories, collections, navigationMenus, products } from "@ecommerce-platform/db/schema";
import { and, eq, ne } from "drizzle-orm";
import { conflict, notFound } from "../../../lib/api-error";
import type { LinkInput } from "../schemas";

export function createId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}

export async function assertNavigationMenuExists(menuId: string) {
  const [menu] = await db
    .select({ id: navigationMenus.id })
    .from(navigationMenus)
    .where(eq(navigationMenus.id, menuId))
    .limit(1);

  if (!menu) {
    throw notFound("NAVIGATION_MENU_NOT_FOUND", "Navigation menu not found");
  }
}

export async function ensureNavigationHandleAvailable(handle: string, exceptId?: string) {
  const [existing] = await db
    .select({ id: navigationMenus.id })
    .from(navigationMenus)
    .where(
      exceptId
        ? and(eq(navigationMenus.handle, handle), ne(navigationMenus.id, exceptId))
        : eq(navigationMenus.handle, handle),
    )
    .limit(1);

  if (existing) {
    throw conflict("NAVIGATION_HANDLE_CONFLICT", "Navigation handle already exists");
  }
}

export async function validateNavigationTargets(input: {
  links?: LinkInput[];
  groups?: { links: LinkInput[] }[];
}) {
  for (const link of input.links ?? []) {
    await validateNavigationTarget(link);
  }

  for (const group of input.groups ?? []) {
    for (const link of group.links) {
      await validateNavigationTarget(link);
    }
  }
}

export async function validateNavigationTarget(link: LinkInput) {
  if (link.targetType === "url") {
    return;
  }

  const targetId = link.targetId!;
  const table =
    link.targetType === "product"
      ? products
      : link.targetType === "category"
        ? categories
        : collections;

  const [target] = await db
    .select({ id: table.id })
    .from(table)
    .where(eq(table.id, targetId))
    .limit(1);

  if (!target) {
    throw notFound("NAVIGATION_TARGET_NOT_FOUND", "Navigation target not found");
  }
}
