import { env } from "@ecommerce-platform/env/server";
import { OpenAPIHono } from "@hono/zod-openapi";
import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { getSessionUser } from "../../auth";
import { mapCart } from "../mappers";
import { getOrCreateCurrentCart } from "../mutations/current-cart";
import { addCartItem, removeCartItem, updateCartItem } from "../mutations/items";
import {
  updateCartCoupon,
  updateCartShippingAddress,
  updateCartShippingMethod,
} from "../mutations/update-cart";
import {
  addCartItemSchema,
  shippingAddressSchema,
  shippingMethodSchema,
  updateCartItemSchema,
  updateCouponSchema,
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

const itemIdParamsSchema = z.object({
  itemId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "itemId", in: "path" },
      example: "citem_123",
    }),
});

const dateTimeSchema = z.string().datetime();
const cartAddressResponseSchema = z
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
const cartShippingMethodResponseSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().optional(),
    description: z.string().optional(),
  })
  .nullable();
const cartItemResponseSchema = z.object({
  id: z.string(),
  cartId: z.string(),
  variantId: z.string(),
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
  updatedAt: dateTimeSchema,
});
const cartResponseSchema = z.object({
  id: z.string(),
  userId: z.string().nullable(),
  status: z.string(),
  currency: z.string(),
  couponCode: z.string().nullable(),
  shippingAddress: cartAddressResponseSchema,
  shippingMethod: cartShippingMethodResponseSchema,
  subtotal: z.number(),
  discountTotal: z.number(),
  shippingTotal: z.number(),
  taxTotal: z.number(),
  total: z.number(),
  items: z.array(cartItemResponseSchema),
  createdAt: dateTimeSchema,
  updatedAt: dateTimeSchema,
});

export const cartRoutes = new OpenAPIHono();

cartRoutes.openapi(
  createRoute({
    method: "get",
    path: "/cart",
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(cartResponseSchema)),
        description: "Get current cart",
      },
    },
  }),
  async (c) => {
    const result = await getCurrentCart(c);

    return c.json({ data: mapCart(result.cart) }, 200);
  },
);

cartRoutes.openapi(
  createRoute({
    method: "post",
    path: "/cart/items",
    middleware: jsonValidator(addCartItemSchema),
    request: { body: jsonBody(addCartItemSchema) },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(cartResponseSchema)),
        description: "Add a cart item",
      },
    },
  }),
  async (c) => {
    const result = await getCurrentCart(c);
    const cart = await addCartItem(result.cart, c.req.valid("json"));

    return c.json({ data: mapCart(cart) }, 200);
  },
);

cartRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/cart/items/{itemId}",
    middleware: jsonValidator(updateCartItemSchema),
    request: {
      params: itemIdParamsSchema,
      body: jsonBody(updateCartItemSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(cartResponseSchema)),
        description: "Update a cart item",
      },
    },
  }),
  async (c) => {
    const result = await getCurrentCart(c);
    const cart = await updateCartItem(
      result.cart,
      c.req.valid("param").itemId,
      c.req.valid("json"),
    );

    return c.json({ data: mapCart(cart) }, 200);
  },
);

cartRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/cart/items/{itemId}",
    request: { params: itemIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(cartResponseSchema)),
        description: "Remove a cart item",
      },
    },
  }),
  async (c) => {
    const result = await getCurrentCart(c);
    const cart = await removeCartItem(result.cart, c.req.valid("param").itemId);

    return c.json({ data: mapCart(cart) }, 200);
  },
);

cartRoutes.openapi(
  createRoute({
    method: "put",
    path: "/cart/coupon",
    middleware: jsonValidator(updateCouponSchema),
    request: { body: jsonBody(updateCouponSchema) },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(cartResponseSchema)),
        description: "Set cart coupon code",
      },
    },
  }),
  async (c) => {
    const result = await getCurrentCart(c);
    const cart = await updateCartCoupon(result.cart, c.req.valid("json").couponCode);

    return c.json({ data: mapCart(cart) }, 200);
  },
);

cartRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/cart/coupon",
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(cartResponseSchema)),
        description: "Clear cart coupon code",
      },
    },
  }),
  async (c) => {
    const result = await getCurrentCart(c);
    const cart = await updateCartCoupon(result.cart, null);

    return c.json({ data: mapCart(cart) }, 200);
  },
);

cartRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/cart/shipping-address",
    middleware: jsonValidator(shippingAddressSchema),
    request: { body: jsonBody(shippingAddressSchema) },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(cartResponseSchema)),
        description: "Set cart shipping estimate address",
      },
    },
  }),
  async (c) => {
    const result = await getCurrentCart(c);
    const cart = await updateCartShippingAddress(result.cart, c.req.valid("json"));

    return c.json({ data: mapCart(cart) }, 200);
  },
);

cartRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/cart/shipping-method",
    middleware: jsonValidator(shippingMethodSchema),
    request: { body: jsonBody(shippingMethodSchema) },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema(cartResponseSchema)),
        description: "Set cart shipping estimate method",
      },
    },
  }),
  async (c) => {
    const result = await getCurrentCart(c);
    const cart = await updateCartShippingMethod(result.cart, c.req.valid("json"));

    return c.json({ data: mapCart(cart) }, 200);
  },
);

async function getCurrentCart(c: Context) {
  const sessionUser = await getSessionUser(c.req.raw.headers);
  const result = await getOrCreateCurrentCart({
    cartId: getCookie(c, CART_COOKIE_NAME),
    userId: sessionUser?.id ?? null,
  });

  setCookie(c, CART_COOKIE_NAME, result.cartIdForCookie, {
    httpOnly: true,
    maxAge: CART_COOKIE_MAX_AGE_SECONDS,
    path: "/",
    sameSite: "Lax",
    secure: env.NODE_ENV === "production",
  });

  return result;
}
