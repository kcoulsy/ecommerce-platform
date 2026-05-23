import { env } from "@ecommerce-platform/env/server";
import { OpenAPIHono } from "@hono/zod-openapi";
import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import { forbidden, unauthorized } from "../../../lib/api-error";
import { getAdminActor, requireAdmin } from "../../../middleware/admin";
import { getSessionUser } from "../../auth";
import { getCheckoutSessionById } from "../../checkout/queries/get-checkout-session";
import { mapOrder, mapOrderSummary } from "../mappers";
import { createRefund } from "../mutations/create-refund";
import { createOrderFromCheckoutSession } from "../mutations/create-order-from-checkout";
import { updateOrderStatus } from "../mutations/update-order-status";
import { getOrderById } from "../queries/get-order";
import { listOrders } from "../queries/list-orders";
import {
  confirmPaymentSchema,
  createRefundSchema,
  listOrdersQuerySchema,
  updateOrderStatusSchema,
} from "../schemas";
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

const orderIdParamsSchema = z.object({
  orderId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "orderId", in: "path" },
      example: "ord_123",
    }),
});

const dateTimeSchema = z.string().datetime();
const addressResponseSchema = z.record(z.string(), z.unknown()).nullable();
const shippingMethodResponseSchema = z.record(z.string(), z.unknown()).nullable();
const orderItemResponseSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  checkoutSessionItemId: z.string().nullable(),
  variantId: z.string(),
  reservationId: z.string().nullable(),
  quantity: z.number(),
  unitPrice: z.number(),
  currency: z.string(),
  productName: z.string(),
  productSlug: z.string(),
  variantSku: z.string(),
  variantTitle: z.string(),
  imageUrl: z.string().nullable(),
  lineTotal: z.number(),
  quantityFulfilled: z.number(),
  quantityRefunded: z.number(),
  createdAt: dateTimeSchema,
});
const orderEventResponseSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  type: z.string(),
  actorId: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()).nullable(),
  createdAt: dateTimeSchema,
});
const orderResponseSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  checkoutSessionId: z.string(),
  cartId: z.string(),
  userId: z.string().nullable(),
  customerId: z.string().nullable(),
  status: z.string(),
  paymentStatus: z.string(),
  fulfillmentStatus: z.string(),
  currency: z.string(),
  couponCode: z.string().nullable(),
  shippingAddress: addressResponseSchema,
  billingAddress: addressResponseSchema,
  shippingMethod: shippingMethodResponseSchema,
  subtotal: z.number(),
  discountTotal: z.number(),
  shippingTotal: z.number(),
  taxTotal: z.number(),
  total: z.number(),
  paymentProvider: z.string().nullable(),
  paymentIntentId: z.string().nullable(),
  placedAt: dateTimeSchema,
  items: z.array(orderItemResponseSchema),
  events: z.array(orderEventResponseSchema),
  createdAt: dateTimeSchema,
  updatedAt: dateTimeSchema,
});
const orderSummaryResponseSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  userId: z.string().nullable(),
  customerId: z.string().nullable(),
  status: z.string(),
  paymentStatus: z.string(),
  fulfillmentStatus: z.string(),
  currency: z.string(),
  total: z.number(),
  itemCount: z.number(),
  placedAt: dateTimeSchema,
  createdAt: dateTimeSchema,
  updatedAt: dateTimeSchema,
});

export const orderRoutes = new OpenAPIHono();

orderRoutes.use("/admin/*", requireAdmin);

orderRoutes.openapi(
  createRoute({
    method: "post",
    path: "/internal/payments/confirm",
    middleware: jsonValidator(confirmPaymentSchema),
    request: { body: jsonBody(confirmPaymentSchema) },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema(orderResponseSchema)),
        description: "Confirm a trusted payment and create an order",
      },
    },
  }),
  async (c) => {
    assertInternalPaymentSecret(c.req.raw.headers);
    const input = c.req.valid("json");

    if (input.verifiedPaymentStatus !== "paid") {
      throw forbidden("Payment confirmation was not successful");
    }

    const checkoutSession = await getCheckoutSessionById(input.checkoutSessionId);
    const order = await createOrderFromCheckoutSession(checkoutSession, {
      paymentProvider: input.paymentProvider,
      paymentIntentId: input.paymentIntentId,
      verifiedPaymentStatus: input.verifiedPaymentStatus,
      idempotencyKey: input.idempotencyKey,
    });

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
        content: jsonContent(paginatedDataResponseSchema(orderSummaryResponseSchema)),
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
        content: jsonContent(dataResponseSchema(orderResponseSchema)),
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
        content: jsonContent(paginatedDataResponseSchema(orderSummaryResponseSchema)),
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
        content: jsonContent(dataResponseSchema(orderResponseSchema)),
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
        content: jsonContent(dataResponseSchema(orderResponseSchema)),
        description: "Update admin order status",
      },
    },
  }),
  async (c) => {
    const order = await updateOrderStatus(c.req.valid("param").orderId, c.req.valid("json"), {
      actorId: getAdminActor(c).id,
    });

    return c.json({ data: mapOrder(order) }, 200);
  },
);

orderRoutes.openapi(
  createRoute({
    method: "post",
    path: "/admin/orders/{orderId}/refunds",
    middleware: jsonValidator(createRefundSchema),
    request: {
      params: orderIdParamsSchema,
      body: jsonBody(createRefundSchema),
    },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema(orderResponseSchema)),
        description: "Create an admin refund for an order",
      },
    },
  }),
  async (c) => {
    const order = await createRefund(c.req.valid("param").orderId, c.req.valid("json"), {
      actorId: getAdminActor(c).id,
    });

    return c.json({ data: mapOrder(order) }, 201);
  },
);

async function getIdentity(c: Context) {
  const sessionUser = await getSessionUser(c.req.raw.headers);

  return {
    cartId: getCookie(c, CART_COOKIE_NAME),
    userId: sessionUser?.id ?? null,
  };
}

function assertInternalPaymentSecret(headers: Headers) {
  if (env.NODE_ENV === "production") {
    throw forbidden("Internal payment confirmation is disabled in production");
  }

  if (headers.get("x-internal-payment-secret") !== env.INTERNAL_PAYMENT_SECRET) {
    throw forbidden("Internal payment access required");
  }
}

function assertOrderOwner(order: { userId: string | null }, identity: { userId?: string | null }) {
  if (!order.userId || identity.userId !== order.userId) {
    throw forbidden("Order access denied");
  }
}
