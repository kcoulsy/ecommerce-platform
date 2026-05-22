import { auth } from "@ecommerce-platform/auth";
import { OpenAPIHono } from "@hono/zod-openapi";
import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import { forbidden, unauthorized } from "../../../lib/api-error";
import { requireAdmin } from "../../../middleware/admin";
import { assertCheckoutSessionOwner } from "../../checkout/mutations/helpers";
import { getCheckoutSessionById } from "../../checkout/queries/get-checkout-session";
import { mapOrder, mapOrderSummary } from "../mappers";
import { createOrderFromCheckoutSession } from "../mutations/create-order-from-checkout";
import { updateOrderStatus } from "../mutations/update-order-status";
import { getOrderById } from "../queries/get-order";
import { listOrders } from "../queries/list-orders";
import { completeCheckoutSchema, listOrdersQuerySchema, updateOrderStatusSchema } from "../schemas";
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

const CART_COOKIE_NAME = "ep_cart_id";

type SessionUser = {
  id?: string;
};

const orderIdParamsSchema = z.object({
  orderId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "orderId", in: "path" },
      example: "ord_123",
    }),
});

const checkoutSessionIdParamsSchema = z.object({
  checkoutSessionId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "checkoutSessionId", in: "path" },
      example: "chk_123",
    }),
});

export const orderRoutes = new OpenAPIHono();

orderRoutes.use("/admin/*", requireAdmin);

orderRoutes.openapi(
  createRoute({
    method: "post",
    path: "/checkout-sessions/{checkoutSessionId}/complete",
    middleware: jsonValidator(completeCheckoutSchema),
    request: {
      params: checkoutSessionIdParamsSchema,
      body: jsonBody(completeCheckoutSchema),
    },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Complete checkout session and create order",
      },
    },
  }),
  async (c) => {
    const checkoutSession = await getCheckoutSessionById(c.req.valid("param").checkoutSessionId);
    assertCheckoutSessionOwner(checkoutSession, await getIdentity(c));

    const order = await createOrderFromCheckoutSession(checkoutSession, c.req.valid("json"));

    return c.json({ data: mapOrder(order) }, 201);
  },
);

orderRoutes.openapi(
  createRoute({
    method: "get",
    path: "/me/orders",
    middleware: queryValidator(listOrdersQuerySchema),
    request: { query: listOrdersQuerySchema },
    responses: {
      200: {
        content: jsonContent(paginatedDataResponseSchema),
        description: "List current customer orders",
      },
    },
  }),
  async (c) => {
    const identity = await getIdentity(c);

    if (!identity.userId) {
      throw unauthorized("Authentication required");
    }

    const result = await listOrders({ ...c.req.valid("query"), userId: identity.userId });

    return c.json(
      {
        data: result.data.map(mapOrderSummary),
        pageInfo: result.pageInfo,
      },
      200,
    );
  },
);

orderRoutes.openapi(
  createRoute({
    method: "get",
    path: "/orders/{orderId}",
    request: { params: orderIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get current customer order",
      },
    },
  }),
  async (c) => {
    const order = await getOrderById(c.req.valid("param").orderId);
    assertOrderOwner(order, await getIdentity(c));

    return c.json({ data: mapOrder(order) }, 200);
  },
);

orderRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/orders",
    middleware: queryValidator(listOrdersQuerySchema),
    request: { query: listOrdersQuerySchema },
    responses: {
      200: {
        content: jsonContent(paginatedDataResponseSchema),
        description: "List admin orders",
      },
    },
  }),
  async (c) => {
    const result = await listOrders(c.req.valid("query"));

    return c.json(
      {
        data: result.data.map(mapOrderSummary),
        pageInfo: result.pageInfo,
      },
      200,
    );
  },
);

orderRoutes.openapi(
  createRoute({
    method: "get",
    path: "/admin/orders/{orderId}",
    request: { params: orderIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get admin order",
      },
    },
  }),
  async (c) => {
    const order = await getOrderById(c.req.valid("param").orderId);

    return c.json({ data: mapOrder(order) }, 200);
  },
);

orderRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/admin/orders/{orderId}/status",
    middleware: jsonValidator(updateOrderStatusSchema),
    request: {
      params: orderIdParamsSchema,
      body: jsonBody(updateOrderStatusSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update admin order status",
      },
    },
  }),
  async (c) => {
    const order = await updateOrderStatus(c.req.valid("param").orderId, c.req.valid("json"), {
      actorId: c.req.raw.headers.get("x-test-user-id"),
    });

    return c.json({ data: mapOrder(order) }, 200);
  },
);

async function getIdentity(c: Context) {
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  });
  const sessionUser = session?.user as SessionUser | undefined;

  return {
    cartId: getCookie(c, CART_COOKIE_NAME),
    userId: sessionUser?.id ?? null,
  };
}

function assertOrderOwner(order: { userId: string | null }, identity: { userId?: string | null }) {
  if (!order.userId || identity.userId !== order.userId) {
    throw forbidden("Order access denied");
  }
}
