import { db } from "@ecommerce-platform/db";
import { categories, collections, products } from "@ecommerce-platform/db/schema";
import { OpenAPIHono } from "@hono/zod-openapi";
import { inArray } from "drizzle-orm";
import { requireAdmin } from "../../../middleware/admin";
import { mapNavigationMenu, mapNavigationMenuSummary, type NavigationMenuResponse } from "../mappers";
import { createNavigationMenu } from "../mutations/create-navigation-menu";
import { replaceNavigationStructure } from "../mutations/replace-navigation-structure";
import { updateNavigationMenu } from "../mutations/update-navigation-menu";
import {
  getNavigationMenuByHandle,
  getNavigationMenuById,
  getNavigationMenuByLocation,
} from "../queries/get-navigation-menu";
import { listNavigationMenus } from "../queries/list-navigation-menus";
import {
  createNavigationMenuSchema,
  replaceNavigationStructureSchema,
  updateNavigationMenuSchema,
} from "../schemas";
import {
  createRoute,
  dataResponseSchema,
  jsonBody,
  jsonContent,
  jsonValidator,
  z,
} from "./helpers";

const handleParamsSchema = z.object({
  handle: z
    .string()
    .min(1)
    .openapi({
      param: { name: "handle", in: "path" },
      example: "header",
    }),
});

const menuIdParamsSchema = z.object({
  menuId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "menuId", in: "path" },
      example: "nav_123",
    }),
});

const listResponseSchema = z.object({ data: z.array(z.unknown()) });

export const navigationRoutes = new OpenAPIHono();

navigationRoutes.use("/admin/*", requireAdmin);

navigationRoutes.openapi(
  createRoute({
    method: "get",
    path: "/navigation/{handle}",
    request: { params: handleParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get storefront navigation menu",
      },
    },
  }),
  async (c) => {
    const handle = c.req.valid("param").handle;
    const menu = await getStorefrontNavigationMenu(handle);
    const data = await resolveStorefrontTargetSlugs(mapNavigationMenu(menu));

    return c.json({ data }, 200);
  },
);

async function getStorefrontNavigationMenu(handle: string) {
  try {
    return await getNavigationMenuByHandle(handle, {
      storefrontOnly: true,
    });
  } catch (error) {
    if (handle !== "header" && handle !== "footer") {
      throw error;
    }

    return getNavigationMenuByLocation(handle, { storefrontOnly: true });
  }
}

async function resolveStorefrontTargetSlugs(menu: NavigationMenuResponse) {
  const links = allLinks(menu);
  const categorySlugs = await slugsById(
    links.filter((link) => link.targetType === "category").map((link) => link.targetId),
    categories,
  );
  const collectionSlugs = await slugsById(
    links.filter((link) => link.targetType === "collection").map((link) => link.targetId),
    collections,
  );
  const productSlugs = await slugsById(
    links.filter((link) => link.targetType === "product").map((link) => link.targetId),
    products,
  );

  for (const link of links) {
    if (!link.targetId) continue;

    if (link.targetType === "category") {
      link.targetId = categorySlugs.get(link.targetId) ?? link.targetId;
    } else if (link.targetType === "collection") {
      link.targetId = collectionSlugs.get(link.targetId) ?? link.targetId;
    } else if (link.targetType === "product") {
      link.targetId = productSlugs.get(link.targetId) ?? link.targetId;
    }
  }

  return menu;
}

function allLinks(menu: NavigationMenuResponse) {
  return [
    ...menu.links,
    ...menu.links.flatMap((link) => link.groups.flatMap((group) => group.links)),
    ...menu.groups.flatMap((group) => group.links),
  ];
}

async function slugsById(
  ids: Array<string | null>,
  table: typeof categories | typeof collections | typeof products,
) {
  const targetIds = ids.filter((id): id is string => Boolean(id));
  if (targetIds.length === 0) return new Map<string, string>();

  const rows = await db
    .select({ id: table.id, slug: table.slug })
    .from(table)
    .where(inArray(table.id, targetIds));

  return new Map(rows.map((row) => [row.id, row.slug]));
}

navigationRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/navigation",
    responses: {
      200: {
        content: jsonContent(listResponseSchema),
        description: "List navigation menus",
      },
    },
  }),
  async (c) => {
    const menus = await listNavigationMenus();

    return c.json({ data: menus.map(mapNavigationMenuSummary) }, 200);
  },
);

navigationRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/navigation",
    middleware: jsonValidator(createNavigationMenuSchema),
    request: { body: jsonBody(createNavigationMenuSchema) },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create navigation menu",
      },
    },
  }),
  async (c) => {
    const menu = await createNavigationMenu(c.req.valid("json"));

    return c.json({ data: mapNavigationMenu({ ...menu, links: [], groups: [] }) }, 201);
  },
);

navigationRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/navigation/{menuId}",
    request: { params: menuIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get navigation menu",
      },
    },
  }),
  async (c) => {
    const menu = await getNavigationMenuById(c.req.valid("param").menuId);

    return c.json({ data: mapNavigationMenu(menu) }, 200);
  },
);

navigationRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/navigation/{menuId}",
    middleware: jsonValidator(updateNavigationMenuSchema),
    request: {
      params: menuIdParamsSchema,
      body: jsonBody(updateNavigationMenuSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update navigation menu metadata",
      },
    },
  }),
  async (c) => {
    const menu = await updateNavigationMenu(c.req.valid("param").menuId, c.req.valid("json"));

    return c.json({ data: mapNavigationMenu(menu) }, 200);
  },
);

navigationRoutes.openapi(
  createRoute({
    method: "put",
    path: "/admin/navigation/{menuId}/structure",
    middleware: jsonValidator(replaceNavigationStructureSchema),
    request: {
      params: menuIdParamsSchema,
      body: jsonBody(replaceNavigationStructureSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Replace navigation menu structure",
      },
    },
  }),
  async (c) => {
    const menu = await replaceNavigationStructure(c.req.valid("param").menuId, c.req.valid("json"));

    return c.json({ data: mapNavigationMenu(menu) }, 200);
  },
);
