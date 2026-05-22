import { OpenAPIHono } from "@hono/zod-openapi";
import { requireAdmin } from "../../../middleware/admin";
import { mapInventory, mapInventoryAdjustment, mapInventoryView } from "../mappers";
import { createInventoryAdjustment } from "../mutations/create-inventory-adjustment";
import { updateInventory } from "../mutations/update-inventory";
import { getInventoryByVariantId } from "../queries/get-inventory";
import { listInventory } from "../queries/list-inventory";
import {
  createRoute,
  dataResponseSchema,
  jsonBody,
  jsonContent,
  jsonValidator,
  paginatedDataResponseSchema,
  queryValidator,
  z,
} from "./helpers";
import {
  createInventoryAdjustmentSchema,
  listInventoryQuerySchema,
  updateInventorySchema,
} from "../schemas";

const variantIdParamsSchema = z.object({
  variantId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "variantId", in: "path" },
      example: "var_123",
    }),
});

export const inventoryRoutes = new OpenAPIHono();

inventoryRoutes.use("/admin/*", requireAdmin);

inventoryRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/inventory",
    middleware: queryValidator(listInventoryQuerySchema),
    request: { query: listInventoryQuerySchema },
    responses: {
      200: {
        content: jsonContent(paginatedDataResponseSchema),
        description: "List admin inventory",
      },
    },
  }),
  async (c) => {
    const result = await listInventory(c.req.valid("query"));

    return c.json(
      {
        data: result.data.map(mapInventoryView),
        pageInfo: result.pageInfo,
      },
      200,
    );
  },
);

inventoryRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/inventory/{variantId}",
    request: { params: variantIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get admin inventory for a variant",
      },
    },
  }),
  async (c) => {
    const inventory = await getInventoryByVariantId(c.req.valid("param").variantId);

    return c.json({ data: mapInventoryView(inventory) }, 200);
  },
);

inventoryRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/variants/{variantId}/inventory",
    request: { params: variantIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get admin inventory for a variant",
      },
    },
  }),
  async (c) => {
    const inventory = await getInventoryByVariantId(c.req.valid("param").variantId);

    return c.json({ data: mapInventory(inventory.inventory) }, 200);
  },
);

inventoryRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/inventory/{variantId}",
    middleware: jsonValidator(updateInventorySchema),
    request: {
      params: variantIdParamsSchema,
      body: jsonBody(updateInventorySchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update variant inventory",
      },
    },
  }),
  async (c) => {
    const inventory = await updateInventory(c.req.valid("param").variantId, c.req.valid("json"));

    return c.json({ data: mapInventory(inventory) }, 200);
  },
);

inventoryRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/variants/{variantId}/inventory",
    middleware: jsonValidator(updateInventorySchema),
    request: {
      params: variantIdParamsSchema,
      body: jsonBody(updateInventorySchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update variant inventory",
      },
    },
  }),
  async (c) => {
    const inventory = await updateInventory(c.req.valid("param").variantId, c.req.valid("json"));

    return c.json({ data: mapInventory(inventory) }, 200);
  },
);

inventoryRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/inventory/{variantId}/adjustments",
    middleware: jsonValidator(createInventoryAdjustmentSchema),
    request: {
      params: variantIdParamsSchema,
      body: jsonBody(createInventoryAdjustmentSchema),
    },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create inventory adjustment",
      },
    },
  }),
  async (c) => {
    const result = await createInventoryAdjustment(
      c.req.valid("param").variantId,
      c.req.valid("json"),
      { actorId: c.req.raw.headers.get("x-test-user-id") },
    );

    return c.json(
      {
        data: {
          inventory: mapInventory(result.inventory),
          adjustment: mapInventoryAdjustment(result.adjustment),
        },
      },
      201,
    );
  },
);
