import { OpenAPIHono } from "@hono/zod-openapi";
import { getAdminActor, requireAdmin } from "../../../middleware/admin";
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

const dateTimeSchema = z.string().datetime();
const inventoryResponseSchema = z
  .object({
    variantId: z.string(),
    quantityOnHand: z.number(),
    quantityReserved: z.number(),
    available: z.number(),
    inventoryPolicy: z.string(),
    lowStockThreshold: z.number(),
    updatedAt: dateTimeSchema,
  })
  .nullable();
const inventoryViewResponseSchema = z.object({
  variantId: z.string(),
  quantityOnHand: z.number(),
  quantityReserved: z.number(),
  available: z.number(),
  inventoryPolicy: z.string(),
  lowStockThreshold: z.number(),
  updatedAt: dateTimeSchema,
  variant: z.object({
    id: z.string(),
    sku: z.string(),
    active: z.boolean(),
  }),
  product: z.object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
    status: z.string(),
  }),
});
const inventoryAdjustmentResponseSchema = z.object({
  id: z.string(),
  variantId: z.string(),
  delta: z.number(),
  reason: z.string(),
  note: z.string().nullable(),
  actorId: z.string().nullable(),
  quantityOnHandBefore: z.number(),
  quantityOnHandAfter: z.number(),
  createdAt: dateTimeSchema,
});
const inventoryAdjustmentResultResponseSchema = z.object({
  inventory: inventoryResponseSchema,
  adjustment: inventoryAdjustmentResponseSchema,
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
        content: jsonContent(paginatedDataResponseSchema(inventoryViewResponseSchema)),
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
        content: jsonContent(dataResponseSchema(inventoryViewResponseSchema)),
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
        content: jsonContent(dataResponseSchema(inventoryResponseSchema)),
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
        content: jsonContent(dataResponseSchema(inventoryResponseSchema)),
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
        content: jsonContent(dataResponseSchema(inventoryResponseSchema)),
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
        content: jsonContent(dataResponseSchema(inventoryAdjustmentResultResponseSchema)),
        description: "Create inventory adjustment",
      },
    },
  }),
  async (c) => {
    const result = await createInventoryAdjustment(
      c.req.valid("param").variantId,
      c.req.valid("json"),
      { actorId: getAdminActor(c).id },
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
