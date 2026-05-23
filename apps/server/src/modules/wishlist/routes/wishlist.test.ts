import { beforeEach, describe, expect, test } from "bun:test";
import { app, resetTestDatabase } from "../../../test/setup";
import { customerHeaders, json, jsonRequest } from "../../../test/http";
import {
  createAttribute,
  createAttributeOption,
  createProduct,
  createVariant,
} from "../../products/routes/test-helpers";

beforeEach(resetTestDatabase);

describe("wishlist routes", () => {
  test("creates a default wishlist for the current customer", async () => {
    const response = await app.request("/v1/me/wishlists", { headers: customerHeaders });

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      data: [
        {
          name: "Wishlist",
          isDefault: true,
          visibility: "private",
          itemCount: 0,
        },
      ],
    });
  });

  test("adds product and variant wishlist items idempotently", async () => {
    const variant = await createSellableVariant();
    const wishlist = await createWishlist();

    const addProduct = await jsonRequest(
      "POST",
      `/v1/me/wishlists/${wishlist.id}/items`,
      { productId: variant.productId, note: "Maybe later" },
      customerHeaders,
    );
    expect(addProduct.status).toBe(200);
    expect(await json(addProduct)).toMatchObject({
      data: {
        items: [
          {
            productId: variant.productId,
            variantId: null,
            note: "Maybe later",
          },
        ],
      },
    });

    const addVariant = await jsonRequest(
      "POST",
      `/v1/me/wishlists/${wishlist.id}/items`,
      { productId: variant.productId, variantId: variant.id },
      customerHeaders,
    );
    expect(addVariant.status).toBe(200);
    const withVariant = await json<{
      data: { items: { id: string; productId: string; variantId: string | null }[] };
    }>(addVariant);
    expect(withVariant.data.items).toHaveLength(2);

    const addVariantAgain = await jsonRequest(
      "POST",
      `/v1/me/wishlists/${wishlist.id}/items`,
      { productId: variant.productId, variantId: variant.id },
      customerHeaders,
    );
    expect(addVariantAgain.status).toBe(200);
    const idempotent = await json<{ data: { items: unknown[] } }>(addVariantAgain);
    expect(idempotent.data.items).toHaveLength(2);
  });

  test("paginates current customer wishlists with the default wishlist first", async () => {
    await createWishlist({ name: "Second list" });
    await createWishlist({ name: "Third list" });
    await createWishlist({ name: "Fourth list" });

    const firstPage = await app.request("/v1/me/wishlists?limit=2", {
      headers: customerHeaders,
    });

    expect(firstPage.status).toBe(200);
    const first = await json<{
      data: { name: string; isDefault: boolean }[];
      pageInfo: { nextCursor: string | null; hasNextPage: boolean };
    }>(firstPage);
    expect(first.data).toEqual([
      expect.objectContaining({ name: "Wishlist", isDefault: true }),
      expect.objectContaining({ name: "Second list", isDefault: false }),
    ]);
    expect(first.pageInfo.hasNextPage).toBe(true);
    expect(first.pageInfo.nextCursor).toEqual(expect.any(String));

    const secondPage = await app.request(
      `/v1/me/wishlists?limit=2&cursor=${first.pageInfo.nextCursor}`,
      { headers: customerHeaders },
    );

    expect(secondPage.status).toBe(200);
    const second = await json<{
      data: { name: string; isDefault: boolean }[];
      pageInfo: { nextCursor: string | null; hasNextPage: boolean };
    }>(secondPage);
    expect(second.data).toEqual([
      expect.objectContaining({ name: "Third list", isDefault: false }),
      expect.objectContaining({ name: "Fourth list", isDefault: false }),
    ]);
    expect(second.pageInfo).toEqual({ nextCursor: null, hasNextPage: false });
  });

  test("prevents cross-user access", async () => {
    const wishlist = await createWishlist();

    const response = await app.request(`/v1/me/wishlists/${wishlist.id}`, {
      headers: {
        "content-type": "application/json",
        "x-test-user-id": "admin-user",
      },
    });

    expect(response.status).toBe(404);
    expect(await json(response)).toMatchObject({ error: { code: "WISHLIST_NOT_FOUND" } });
  });

  test("shares wishlist by token when visibility is shared", async () => {
    const variant = await createSellableVariant();
    const wishlist = await createWishlist({ visibility: "shared" });

    await jsonRequest(
      "POST",
      `/v1/me/wishlists/${wishlist.id}/items`,
      { productId: variant.productId, variantId: variant.id },
      customerHeaders,
    );

    const shared = await app.request(`/v1/wishlists/shared/${wishlist.shareToken}`);

    expect(shared.status).toBe(200);
    expect(await json(shared)).toMatchObject({
      data: {
        id: wishlist.id,
        visibility: "shared",
        items: [{ productId: variant.productId, variantId: variant.id }],
      },
    });
  });

  test("moves a wishlist variant to the current cart", async () => {
    const variant = await createSellableVariant();
    const wishlist = await createWishlist();
    const add = await jsonRequest(
      "POST",
      `/v1/me/wishlists/${wishlist.id}/items`,
      { productId: variant.productId, variantId: variant.id },
      customerHeaders,
    );
    const added = await json<{ data: { items: { id: string }[] } }>(add);

    const move = await jsonRequest(
      "POST",
      `/v1/me/wishlists/${wishlist.id}/items/${added.data.items[0]!.id}/move-to-cart`,
      { quantity: 2 },
      customerHeaders,
    );

    expect(move.status).toBe(200);
    expect(await json(move)).toMatchObject({
      data: {
        wishlist: { items: [] },
        cartId: expect.stringMatching(/^cart_/),
      },
    });

    const cart = await app.request("/v1/cart", { headers: customerHeaders });
    expect(await json(cart)).toMatchObject({
      data: {
        items: [{ variantId: variant.id, quantity: 2 }],
      },
    });
  });
});

async function createWishlist(input: Record<string, unknown> = {}) {
  const response = await jsonRequest(
    "POST",
    "/v1/me/wishlists",
    { name: "Gift ideas", ...input },
    customerHeaders,
  );
  expect(response.status).toBe(201);

  return json<{ data: { id: string; shareToken: string | null } }>(response).then(
    (body) => body.data,
  );
}

async function createSellableVariant() {
  const attribute = await createAttribute({
    name: `Wishlist Size ${crypto.randomUUID()}`,
    slug: `wishlist-size-${crypto.randomUUID()}`,
  });
  const option = await createAttributeOption(attribute.data.id, {
    name: "Small",
    slug: `small-${crypto.randomUUID()}`,
  });
  const product = await createProduct({
    name: "Wishlist Product",
    slug: `wishlist-product-${crypto.randomUUID()}`,
    status: "active",
    attributeIds: [attribute.data.id],
  });
  const variant = await createVariant(product.data.id, {
    sku: `WISH-${crypto.randomUUID()}`,
    price: 2500,
    currency: "USD",
    inventoryPolicy: "deny_when_out_of_stock",
    attributes: [{ attributeId: attribute.data.id, optionId: option.data.id }],
    inventory: {
      quantityOnHand: 10,
      inventoryPolicy: "deny_when_out_of_stock",
    },
  });

  return {
    ...variant.data.variants[0]!,
    productId: product.data.id,
  };
}
