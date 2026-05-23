import { db } from "@ecommerce-platform/db";
import { navigationGroups, navigationLinks } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { validationError } from "../../../lib/api-error";
import type { GroupInput, HeaderLinkInput, replaceNavigationStructureSchema } from "../schemas";
import { getNavigationMenuById } from "../queries/get-navigation-menu";
import { createId, validateNavigationTargets } from "./helpers";
import type { z } from "zod";

type ReplaceNavigationStructureInput = z.infer<typeof replaceNavigationStructureSchema>;

export async function replaceNavigationStructure(
  menuId: string,
  input: ReplaceNavigationStructureInput,
) {
  const existing = await getNavigationMenuById(menuId);

  if (existing.location === "header" && input.groups.length > 0) {
    throw validationError("Header navigation groups must belong to top-level links");
  }

  if (existing.location === "footer" && input.links.length > 0) {
    throw validationError("Footer navigation does not support top-level links");
  }

  await validateNavigationTargets({
    links: input.links,
    groups: [...input.groups, ...input.links.flatMap((link) => link.groups)],
  });

  await db.transaction(async (tx) => {
    await tx.delete(navigationLinks).where(eq(navigationLinks.menuId, menuId));
    await tx.delete(navigationGroups).where(eq(navigationGroups.menuId, menuId));

    if (existing.location === "header") {
      await insertHeaderLinks(tx, menuId, input.links);
    } else {
      await insertGroups(tx, menuId, null, input.groups);
    }
  });

  return getNavigationMenuById(menuId);
}

async function insertHeaderLinks(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  menuId: string,
  links: HeaderLinkInput[],
) {
  for (const linkInput of links) {
    const linkId = createId("navlink");
    await tx.insert(navigationLinks).values({
      id: linkId,
      menuId,
      groupId: null,
      label: linkInput.label,
      url: linkInput.url,
      targetType: linkInput.targetType,
      targetId: linkInput.targetId,
      sortOrder: linkInput.sortOrder,
      active: linkInput.active,
    });

    await insertGroups(tx, menuId, linkId, linkInput.groups);
  }
}

async function insertGroups(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  menuId: string,
  parentLinkId: string | null,
  groups: GroupInput[],
) {
  for (const groupInput of groups) {
    const groupId = createId("navgrp");
    await tx.insert(navigationGroups).values({
      id: groupId,
      menuId,
      parentLinkId,
      title: groupInput.title,
      sortOrder: groupInput.sortOrder,
      active: groupInput.active,
    });

    if (groupInput.links.length > 0) {
      await tx.insert(navigationLinks).values(
        groupInput.links.map((linkInput) => ({
          id: createId("navlink"),
          menuId,
          groupId,
          label: linkInput.label,
          url: linkInput.url,
          targetType: linkInput.targetType,
          targetId: linkInput.targetId,
          sortOrder: linkInput.sortOrder,
          active: linkInput.active,
        })),
      );
    }
  }
}
