import { db } from "@ecommerce-platform/db";
import { cartItems, carts } from "@ecommerce-platform/db/schema";
import { and, eq } from "drizzle-orm";
import { getActiveCartByUserId, getCartById, maybeGetCartById } from "../queries/get-cart";
import type { CartIdentity } from "../types";
import { assertVariantQuantityAvailable, createId, recalculateCart } from "./helpers";

export async function getOrCreateCurrentCart(identity: CartIdentity) {
  if (identity.userId) {
    const result = await getOrCreateCustomerCart({
      cartId: identity.cartId,
      userId: identity.userId,
    });
    return {
      cart: result.cart,
      cartIdForCookie: result.cart.id,
    };
  }

  if (identity.cartId) {
    const cart = await maybeGetCartById(identity.cartId);

    if (cart?.status === "active" && !cart.userId) {
      return { cart, cartIdForCookie: cart.id };
    }
  }

  const cart = await createCart({ userId: null });
  return { cart, cartIdForCookie: cart.id };
}

async function getOrCreateCustomerCart(identity: CartIdentity & { userId: string }) {
  const customerCart = await getActiveCartByUserId(identity.userId!);
  const guestCart =
    identity.cartId && identity.cartId !== customerCart?.id
      ? await maybeGetCartById(identity.cartId)
      : null;

  if (!customerCart && guestCart?.status === "active" && !guestCart.userId) {
    await db.update(carts).set({ userId: identity.userId }).where(eq(carts.id, guestCart.id));
    return { cart: await getCartById(guestCart.id) };
  }

  if (customerCart && guestCart?.status === "active" && !guestCart.userId) {
    await mergeCarts(customerCart.id, guestCart.id);
    return { cart: await getCartById(customerCart.id) };
  }

  if (customerCart) {
    return { cart: customerCart };
  }

  return { cart: await createCart({ userId: identity.userId }) };
}

async function createCart(input: { userId: string | null }) {
  const [cart] = await db
    .insert(carts)
    .values({
      id: createId("cart"),
      userId: input.userId,
    })
    .returning();

  return getCartById(cart!.id);
}

async function mergeCarts(targetCartId: string, sourceCartId: string) {
  const sourceItems = await db.select().from(cartItems).where(eq(cartItems.cartId, sourceCartId));

  for (const sourceItem of sourceItems) {
    const [targetItem] = await db
      .select()
      .from(cartItems)
      .where(
        and(eq(cartItems.cartId, targetCartId), eq(cartItems.variantId, sourceItem.variantId)),
      )
      .limit(1);

    await assertVariantQuantityAvailable(
      sourceItem.variantId,
      sourceItem.quantity + (targetItem?.quantity ?? 0),
    );
  }

  await db.transaction(async (tx) => {
    for (const sourceItem of sourceItems) {
      const [targetItem] = await tx
        .select()
        .from(cartItems)
        .where(
          and(
            eq(cartItems.cartId, targetCartId),
            eq(cartItems.variantId, sourceItem.variantId),
          ),
        )
        .limit(1);

      if (targetItem) {
        await tx
          .update(cartItems)
          .set({ quantity: targetItem.quantity + sourceItem.quantity })
          .where(eq(cartItems.id, targetItem.id));
      } else {
        await tx
          .update(cartItems)
          .set({ cartId: targetCartId })
          .where(eq(cartItems.id, sourceItem.id));
      }
    }

    await tx.update(carts).set({ status: "abandoned" }).where(eq(carts.id, sourceCartId));
  });

  await recalculateCart(targetCartId);
  await recalculateCart(sourceCartId);
}
