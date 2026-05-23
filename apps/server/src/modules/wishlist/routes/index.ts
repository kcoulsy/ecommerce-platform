import { auth } from "@ecommerce-platform/auth";
import { OpenAPIHono } from "@hono/zod-openapi";
import { unauthorized, conflict } from "../../../lib/api-error";
import { getOrCreateCurrentCart } from "../../cart/mutations/current-cart";
import { addCartItem as addCartLineItem } from "../../cart/mutations/items";
import { getOrCreateCustomerForUser } from "../../customers/mutations/create-customer";
import { mapWishlist, mapWishlistSummary } from "../mappers";
import {
  createWishlistForUser,
  getOrCreateDefaultWishlistForUser,
} from "../mutations/create-wishlist";
import { addWishlistItem, deleteWishlist, removeWishlistItem } from "../mutations/items";
import { updateWishlist } from "../mutations/update-wishlist";
import { getSharedWishlist, getWishlistForUser } from "../queries/get-wishlist";
import { listWishlistsForUser } from "../queries/list-wishlists";
import {
  addWishlistItemSchema,
  createWishlistSchema,
  listWishlistsQuerySchema,
  moveWishlistItemToCartSchema,
  updateWishlistSchema,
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

const wishlistIdParamsSchema = z.object({
  wishlistId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "wishlistId", in: "path" },
      example: "wish_123",
    }),
});

const wishlistItemParamsSchema = wishlistIdParamsSchema.extend({
  itemId: z
    .string()
    .min(1)
    .openapi({
      param: { name: "itemId", in: "path" },
      example: "witem_123",
    }),
});

const shareTokenParamsSchema = z.object({
  shareToken: z
    .string()
    .min(1)
    .openapi({
      param: { name: "shareToken", in: "path" },
      example: "2f8a6c...",
    }),
});

export const wishlistRoutes = new OpenAPIHono();

wishlistRoutes.openapi(
  createRoute({
    method: "get",
    path: "/me/wishlists",
    middleware: queryValidator(listWishlistsQuerySchema),
    request: { query: listWishlistsQuerySchema },
    responses: {
      200: {
        content: jsonContent(paginatedDataResponseSchema),
        description: "List current customer wishlists",
      },
    },
  }),
  async (c) => {
    const current = await getCurrentWishlistUser(c.req.raw.headers);
    await getOrCreateDefaultWishlistForUser(current.userId, current.customerId);
    const result = await listWishlistsForUser(current.userId, c.req.valid("query"));

    return c.json(
      {
        data: result.data.map(mapWishlistSummary),
        pageInfo: result.pageInfo,
      },
      200,
    );
  },
);

wishlistRoutes.openapi(
  createRoute({
    method: "post",
    path: "/me/wishlists",
    middleware: jsonValidator(createWishlistSchema),
    request: { body: jsonBody(createWishlistSchema) },
    responses: {
      201: {
        content: jsonContent(dataResponseSchema),
        description: "Create current customer wishlist",
      },
    },
  }),
  async (c) => {
    const current = await getCurrentWishlistUser(c.req.raw.headers);
    const wishlist = await createWishlistForUser(current.userId, {
      ...c.req.valid("json"),
      customerId: current.customerId,
    });

    return c.json({ data: mapWishlist(wishlist) }, 201);
  },
);

wishlistRoutes.openapi(
  createRoute({
    method: "get",
    path: "/me/wishlists/{wishlistId}",
    request: { params: wishlistIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get current customer wishlist",
      },
    },
  }),
  async (c) => {
    const current = await getCurrentWishlistUser(c.req.raw.headers);
    const wishlist = await getWishlistForUser(c.req.valid("param").wishlistId, current.userId);

    return c.json({ data: mapWishlist(wishlist) }, 200);
  },
);

wishlistRoutes.openapi(
  createRoute({
    method: "patch",
    path: "/me/wishlists/{wishlistId}",
    middleware: jsonValidator(updateWishlistSchema),
    request: {
      params: wishlistIdParamsSchema,
      body: jsonBody(updateWishlistSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Update current customer wishlist",
      },
    },
  }),
  async (c) => {
    const current = await getCurrentWishlistUser(c.req.raw.headers);
    const wishlist = await updateWishlist(
      c.req.valid("param").wishlistId,
      current.userId,
      c.req.valid("json"),
    );

    return c.json({ data: mapWishlist(wishlist) }, 200);
  },
);

wishlistRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/me/wishlists/{wishlistId}",
    request: { params: wishlistIdParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Delete current customer wishlist",
      },
    },
  }),
  async (c) => {
    const current = await getCurrentWishlistUser(c.req.raw.headers);
    const wishlistId = c.req.valid("param").wishlistId;
    await deleteWishlist(wishlistId, current.userId);

    return c.json({ data: { id: wishlistId } }, 200);
  },
);

wishlistRoutes.openapi(
  createRoute({
    method: "post",
    path: "/me/wishlists/{wishlistId}/items",
    middleware: jsonValidator(addWishlistItemSchema),
    request: {
      params: wishlistIdParamsSchema,
      body: jsonBody(addWishlistItemSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Add item to current customer wishlist",
      },
    },
  }),
  async (c) => {
    const current = await getCurrentWishlistUser(c.req.raw.headers);
    const wishlist = await addWishlistItem(
      c.req.valid("param").wishlistId,
      current.userId,
      c.req.valid("json"),
    );

    return c.json({ data: mapWishlist(wishlist) }, 200);
  },
);

wishlistRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/me/wishlists/{wishlistId}/items/{itemId}",
    request: { params: wishlistItemParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Remove item from current customer wishlist",
      },
    },
  }),
  async (c) => {
    const current = await getCurrentWishlistUser(c.req.raw.headers);
    const params = c.req.valid("param");
    const wishlist = await removeWishlistItem(params.wishlistId, current.userId, params.itemId);

    return c.json({ data: mapWishlist(wishlist) }, 200);
  },
);

wishlistRoutes.openapi(
  createRoute({
    method: "post",
    path: "/me/wishlists/{wishlistId}/items/{itemId}/move-to-cart",
    middleware: jsonValidator(moveWishlistItemToCartSchema),
    request: {
      params: wishlistItemParamsSchema,
      body: jsonBody(moveWishlistItemToCartSchema),
    },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Move a wishlist item to the current cart",
      },
    },
  }),
  async (c) => {
    const current = await getCurrentWishlistUser(c.req.raw.headers);
    const params = c.req.valid("param");
    const wishlist = await getWishlistForUser(params.wishlistId, current.userId);
    const item = wishlist.items.find((item) => item.id === params.itemId);

    if (!item) {
      throw conflict("WISHLIST_ITEM_CONFLICT", "Wishlist item is not available");
    }

    if (!item.variantId) {
      throw conflict("WISHLIST_ITEM_VARIANT_CONFLICT", "Wishlist item must reference a variant");
    }

    const input = c.req.valid("json");
    const cartResult = await getOrCreateCurrentCart({ cartId: null, userId: current.userId });
    const cart = await addCartLineItem(cartResult.cart, {
      variantId: item.variantId,
      quantity: input.quantity,
    });
    const updatedWishlist = input.removeFromWishlist
      ? await removeWishlistItem(params.wishlistId, current.userId, params.itemId)
      : wishlist;

    return c.json(
      {
        data: {
          wishlist: mapWishlist(updatedWishlist),
          cartId: cart.id,
        },
      },
      200,
    );
  },
);

wishlistRoutes.openapi(
  createRoute({
    method: "get",
    path: "/wishlists/shared/{shareToken}",
    request: { params: shareTokenParamsSchema },
    responses: {
      200: {
        content: jsonContent(dataResponseSchema),
        description: "Get shared wishlist",
      },
    },
  }),
  async (c) => {
    const wishlist = await getSharedWishlist(c.req.valid("param").shareToken);

    return c.json({ data: mapWishlist(wishlist) }, 200);
  },
);

async function getCurrentWishlistUser(headers: Headers) {
  const session = await auth.api.getSession({ headers });
  const sessionUser = session?.user as { id?: string } | undefined;

  if (!sessionUser?.id) {
    throw unauthorized("Authentication required");
  }

  const customer = await getOrCreateCustomerForUser(sessionUser.id);

  return {
    userId: sessionUser.id,
    customerId: customer.customer.id,
  };
}
