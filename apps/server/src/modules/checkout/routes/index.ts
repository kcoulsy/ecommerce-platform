import { auth } from "@ecommerce-platform/auth";
import { env } from "@ecommerce-platform/env/server";
import { OpenAPIHono } from "@hono/zod-openapi";
import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { getOrCreateCurrentCart } from "../../cart";
import { mapCheckoutSession } from "../mappers";
import { createCheckoutSession } from "../mutations/create-checkout-session";
import { assertCheckoutSessionOwner } from "../mutations/helpers";
import {
  createPaymentIntentPlaceholder,
  updateCheckoutShippingAddress,
  updateCheckoutShippingMethod,
} from "../mutations/update-checkout-session";
import { getCheckoutSessionById } from "../queries/get-checkout-session";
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

type SessionUser = {
  id?: string;
};

const checkoutSessionIdParamsSchema = z.object({
  checkoutSessionId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "checkoutSessionId", in: "path" },
      example: "chk_123",
    }),
});

export const checkoutRoutes = new OpenAPIHono();

checkoutRoutes.openapi(
  createRoute({
    method: "post",
    path: "/checkout-sessions",
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create checkout session from current cart",
      },
    },
  }),
  async (c) => {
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
        content: jsonContent(dataResponseSchema),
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
    method: "patch",
    path: "/checkout-sessions/{checkoutSessionId}/shipping-address",
    middleware: jsonValidator(updateCheckoutShippingAddressSchema),
    request: {
      params: checkoutSessionIdParamsSchema,
      body: jsonBody(updateCheckoutShippingAddressSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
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
        content: jsonContent(dataResponseSchema),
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
        content: jsonContent(dataResponseSchema),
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
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  });
  const sessionUser = session?.user as SessionUser | undefined;

  return {
    cartId: getCookie(c, CART_COOKIE_NAME),
    userId: sessionUser?.id ?? null,
  };
}
