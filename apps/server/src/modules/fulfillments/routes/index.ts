import { OpenAPIHono } from "@hono/zod-openapi";
import { getAdminActor, requireAdmin } from "../../../middleware/admin";
import { mapFulfillment } from "../mappers";
import { cancelFulfillment } from "../mutations/cancel-fulfillment";
import { createFulfillment } from "../mutations/create-fulfillment";
import { updateFulfillment } from "../mutations/update-fulfillment";
import { listFulfillmentsForOrder } from "../queries/list-fulfillments";
import { createFulfillmentSchema, updateFulfillmentSchema } from "../schemas";
import { getOrderById } from "../../orders/queries/get-order";
import {
  createRoute,
  dataResponseSchema,
  jsonBody,
  jsonContent,
  jsonValidator,
  z,
} from "./helpers";

const orderIdParamsSchema = z.object({
  orderId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "orderId", in: "path" },
      example: "ord_123",
    }),
});

const fulfillmentIdParamsSchema = z.object({
  fulfillmentId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "fulfillmentId", in: "path" },
      example: "ful_123",
    }),
});

const dateTimeSchema = z.string().datetime();
const fulfillmentItemResponseSchema = z.object({
  id: z.string(),
  fulfillmentId: z.string(),
  orderItemId: z.string(),
  quantity: z.number(),
  createdAt: dateTimeSchema,
});
const fulfillmentResponseSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  status: z.string(),
  carrier: z.string().nullable(),
  trackingNumber: z.string().nullable(),
  trackingUrl: z.string().nullable(),
  shippedAt: dateTimeSchema,
  cancelledAt: dateTimeSchema.nullable(),
  items: z.array(fulfillmentItemResponseSchema),
  createdAt: dateTimeSchema,
  updatedAt: dateTimeSchema,
});
const fulfillmentListResponseSchema = z.array(fulfillmentResponseSchema);

export const fulfillmentRoutes = new OpenAPIHono();

fulfillmentRoutes.use("/admin/*", requireAdmin);

fulfillmentRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/orders/{orderId}/fulfillments",
    request: { params: orderIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(fulfillmentListResponseSchema)),
        description: "List fulfillments for an order",
      },
    },
  }),
  async (c) => {
    const { orderId } = c.req.valid("param");
    await getOrderById(orderId);
    const fulfillments = await listFulfillmentsForOrder(orderId);

    return c.json({ data: fulfillments.map(mapFulfillment) }, 200);
  },
);

fulfillmentRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/orders/{orderId}/fulfillments",
    middleware: jsonValidator(createFulfillmentSchema),
    request: {
      params: orderIdParamsSchema,
      body: jsonBody(createFulfillmentSchema),
    },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema(fulfillmentResponseSchema)),
        description: "Create a fulfillment for order items",
      },
    },
  }),
  async (c) => {
    const fulfillment = await createFulfillment(c.req.valid("param").orderId, c.req.valid("json"), {
      actorId: getAdminActor(c).id,
    });

    return c.json({ data: mapFulfillment(fulfillment) }, 201);
  },
);

fulfillmentRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/fulfillments/{fulfillmentId}",
    middleware: jsonValidator(updateFulfillmentSchema),
    request: {
      params: fulfillmentIdParamsSchema,
      body: jsonBody(updateFulfillmentSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(fulfillmentResponseSchema)),
        description: "Update fulfillment tracking details",
      },
    },
  }),
  async (c) => {
    const fulfillment = await updateFulfillment(
      c.req.valid("param").fulfillmentId,
      c.req.valid("json"),
      { actorId: getAdminActor(c).id },
    );

    return c.json({ data: mapFulfillment(fulfillment) }, 200);
  },
);

fulfillmentRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/fulfillments/{fulfillmentId}/cancel",
    request: { params: fulfillmentIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(fulfillmentResponseSchema)),
        description: "Cancel a fulfillment and release fulfilled quantities",
      },
    },
  }),
  async (c) => {
    const fulfillment = await cancelFulfillment(c.req.valid("param").fulfillmentId, {
      actorId: getAdminActor(c).id,
    });

    return c.json({ data: mapFulfillment(fulfillment) }, 200);
  },
);
