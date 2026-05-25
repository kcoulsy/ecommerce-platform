import { env } from "@ecommerce-platform/env/server";
import { OpenAPIHono } from "@hono/zod-openapi";
import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { getSessionUser } from "../../auth";
import { getOrCreateCurrentCart } from "../../cart";
import { mapOrder } from "../../orders/mappers";
import { getOrderByCheckoutSessionId } from "../../orders/queries/get-order";
import { mapCheckoutSession } from "../mappers";
import { createCheckoutSession } from "../mutations/create-checkout-session";
import { assertCheckoutSessionOwner } from "../mutations/helpers";
import {
  createPaymentIntentPlaceholder,
  updateCheckoutShippingAddress,
  updateCheckoutShippingMethod,
} from "../mutations/update-checkout-session";
import { getCheckoutSessionById, getReusableCheckoutSession } from "../queries/get-checkout-session";
import {
  createPaymentIntentSchema,
  updateCheckoutShippingAddressSchema,
  updateCheckoutShippingMethodSchema,
} from "../schemas";
import {
  createRoute,
  dataResponseSchema,
  jsonBody,
  jsonContent,
  jsonValidator,
  z,
} from "./helpers";

const CART_COOKIE_NAME = "ep_cart_id";
const CART_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

const checkoutSessionIdParamsSchema = z.object({
  checkoutSessionId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "checkoutSessionId", in: "path" },
      example: "chk_123",
    }),
});

const dateTimeSchema = z.string().datetime();
const checkoutAddressResponseSchema = z
  .object({
    name: z.string().optional(),
    line1: z.string().optional(),
    line2: z.string().optional(),
    city: z.string().optional(),
    region: z.string().optional(),
    postalCode: z.string().optional(),
    country: z.string().optional(),
    phone: z.string().optional(),
  })
  .nullable();
const checkoutShippingMethodResponseSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().optional(),
    description: z.string().optional(),
  })
  .nullable();
const checkoutSessionItemResponseSchema = z.object({
  id: z.string(),
  checkoutSessionId: z.string(),
  cartItemId: z.string().nullable(),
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
  createdAt: dateTimeSchema,
});
const checkoutSessionResponseSchema = z.object({
  id: z.string(),
  cartId: z.string(),
  userId: z.string().nullable(),
  status: z.string(),
  currency: z.string(),
  couponCode: z.string().nullable(),
  shippingAddress: checkoutAddressResponseSchema,
  shippingMethod: checkoutShippingMethodResponseSchema,
  subtotal: z.number(),
  discountTotal: z.number(),
  shippingTotal: z.number(),
  taxTotal: z.number(),
  total: z.number(),
  paymentProvider: z.string().nullable(),
  paymentIntentId: z.string().nullable(),
  paymentClientSecret: z.string().nullable(),
  expiresAt: dateTimeSchema,
  items: z.array(checkoutSessionItemResponseSchema),
  createdAt: dateTimeSchema,
  updatedAt: dateTimeSchema,
});
const checkoutOrderItemResponseSchema = z.object({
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
const checkoutOrderEventResponseSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  type: z.string(),
  actorId: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()).nullable(),
  createdAt: dateTimeSchema,
});
const checkoutOrderResponseSchema = z.object({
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
  shippingAddress: z.record(z.string(), z.unknown()).nullable(),
  billingAddress: z.record(z.string(), z.unknown()).nullable(),
  shippingMethod: z.record(z.string(), z.unknown()).nullable(),
  subtotal: z.number(),
  discountTotal: z.number(),
  shippingTotal: z.number(),
  taxTotal: z.number(),
  total: z.number(),
  paymentProvider: z.string().nullable(),
  paymentIntentId: z.string().nullable(),
  placedAt: dateTimeSchema,
  items: z.array(checkoutOrderItemResponseSchema),
  events: z.array(checkoutOrderEventResponseSchema),
  createdAt: dateTimeSchema,
  updatedAt: dateTimeSchema,
});
const checkoutOrderResultResponseSchema = z.object({
  status: z.enum(["pending", "completed", "failed", "expired"]),
  order: checkoutOrderResponseSchema.nullable(),
});

export const checkoutRoutes = new OpenAPIHono();

checkoutRoutes.openapi(
  createRoute({
    method: "post",
    path: "/checkout-sessions",
    responses: {
      201: {
        content: jsonContent(dataResponseSchema(checkoutSessionResponseSchema)),
        description: "Create checkout session from current cart",
      },
    },
  }),
  async (c) => {
    const reusableCheckoutSession = await getReusableCheckoutSession(await getIdentity(c));

    if (reusableCheckoutSession) {
      return c.json({ data: mapCheckoutSession(reusableCheckoutSession) }, 200);
    }

    const result = await getCurrentCart(c);
    const checkoutSession = await createCheckoutSession(result.cart);

    return c.json({ data: mapCheckoutSession(checkoutSession) }, 201);
  },
);

checkoutRoutes.openapi(
  createRoute({
    method: "get",
    path: "/checkout-sessions/{checkoutSessionId}",
    request: { params: checkoutSessionIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(checkoutSessionResponseSchema)),
        description: "Get checkout session",
      },
    },
  }),
  async (c) => {
    const checkoutSession = await getOwnedCheckoutSession(
      c,
      c.req.valid("param").checkoutSessionId,
    );

    return c.json({ data: mapCheckoutSession(checkoutSession) }, 200);
  },
);

checkoutRoutes.openapi(
  createRoute({
    method: "get",
    path: "/checkout-sessions/{checkoutSessionId}/order",
    request: { params: checkoutSessionIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(checkoutOrderResultResponseSchema)),
        description: "Get checkout order result",
      },
    },
  }),
  async (c) => {
    const checkoutSession = await getOwnedCheckoutSession(
      c,
      c.req.valid("param").checkoutSessionId,
    );
    const order = await getOrderByCheckoutSessionId(checkoutSession.id);

    if (order) {
      return c.json({ data: { status: "completed", order: mapOrder(order) } }, 200);
    }

    const status =
      checkoutSession.status === "failed" || checkoutSession.status === "expired"
        ? checkoutSession.status
        : "pending";

    return c.json({ data: { status, order: null } }, 200);
  },
);

checkoutRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/checkout-sessions/{checkoutSessionId}/shipping-address",
    middleware: jsonValidator(updateCheckoutShippingAddressSchema),
    request: {
      params: checkoutSessionIdParamsSchema,
      body: jsonBody(updateCheckoutShippingAddressSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(checkoutSessionResponseSchema)),
        description: "Update checkout shipping address",
      },
    },
  }),
  async (c) => {
    const checkoutSession = await getOwnedCheckoutSession(
      c,
      c.req.valid("param").checkoutSessionId,
    );
    const updated = await updateCheckoutShippingAddress(checkoutSession, c.req.valid("json"));

    return c.json({ data: mapCheckoutSession(updated) }, 200);
  },
);

checkoutRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/checkout-sessions/{checkoutSessionId}/shipping-method",
    middleware: jsonValidator(updateCheckoutShippingMethodSchema),
    request: {
      params: checkoutSessionIdParamsSchema,
      body: jsonBody(updateCheckoutShippingMethodSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(checkoutSessionResponseSchema)),
        description: "Update checkout shipping method",
      },
    },
  }),
  async (c) => {
    const checkoutSession = await getOwnedCheckoutSession(
      c,
      c.req.valid("param").checkoutSessionId,
    );
    const updated = await updateCheckoutShippingMethod(checkoutSession, c.req.valid("json"));

    return c.json({ data: mapCheckoutSession(updated) }, 200);
  },
);

checkoutRoutes.openapi(
  createRoute({
    method: "post",
    path: "/checkout-sessions/{checkoutSessionId}/payment-intent",
    middleware: jsonValidator(createPaymentIntentSchema),
    request: {
      params: checkoutSessionIdParamsSchema,
      body: jsonBody(createPaymentIntentSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(checkoutSessionResponseSchema)),
        description: "Create checkout payment intent placeholder",
      },
    },
  }),
  async (c) => {
    const checkoutSession = await getOwnedCheckoutSession(
      c,
      c.req.valid("param").checkoutSessionId,
    );
    const updated = await createPaymentIntentPlaceholder(checkoutSession, c.req.valid("json"));

    return c.json({ data: mapCheckoutSession(updated) }, 200);
  },
);

async function getOwnedCheckoutSession(c: Context, checkoutSessionId: string) {
  const checkoutSession = await getCheckoutSessionById(checkoutSessionId);
  assertCheckoutSessionOwner(checkoutSession, await getIdentity(c));

  return checkoutSession;
}

async function getCurrentCart(c: Context) {
  const identity = await getIdentity(c);
  const result = await getOrCreateCurrentCart(identity);

  setCookie(c, CART_COOKIE_NAME, result.cartIdForCookie, {
    httpOnly: true,
    maxAge: CART_COOKIE_MAX_AGE_SECONDS,
    path: "/",
    sameSite: "Lax",
    secure: env.NODE_ENV === "production",
  });

  return result;
}

async function getIdentity(c: Context) {
  const sessionUser = await getSessionUser(c.req.raw.headers);

  return {
    cartId: getCookie(c, CART_COOKIE_NAME),
    userId: sessionUser?.id ?? null,
  };
}
