import { db } from "@ecommerce-platform/db";
import {
  attributeOptions,
  attributes,
  cartItems,
  carts,
  productMedia,
  products,
  variantAttributeValues,
  variantInventory,
  variants,
} from "@ecommerce-platform/db/schema";
import { asc, eq, sql } from "drizzle-orm";
import { assertBundleQuantityAvailable } from "../../catalog/bundles";
import { loadCartLinePricingContext } from "../../catalog/cart-pricing-context";
import { resolveVariantPrice } from "../../catalog/resolve-variant-price";
import { conflict, notFound } from "../../../lib/api-error";
import { calculatePricing } from "../../promotions";
import type { CartRow } from "../types";

export function createId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}

export async function recalculateCart(cartId: string) {
  const items = await db.select().from(cartItems).where(eq(cartItems.cartId, cartId));

  const [cart] = await db.select().from(carts).where(eq(carts.id, cartId)).limit(1);

  if (!cart) {
    throw notFound("CART_NOT_FOUND", "Cart not found");
  }

  const pricingItems = await loadCartLinePricingContext(
    items.map((item) => ({
      variantId: item.variantId,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
    })),
  );

  const totals = await calculatePricing({
    ...cart,
    items: pricingItems,
  });

  await db
    .update(carts)
    .set({
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      shippingTotal: totals.shippingTotal,
      taxTotal: totals.taxTotal,
      total: totals.total,
    })
    .where(eq(carts.id, cartId));
}

export async function assertCartCurrency(cart: CartRow, variantCurrency: string) {
  const [result] = await db
    .select({ count: sql<number>`count(*)` })
    .from(cartItems)
    .where(eq(cartItems.cartId, cart.id));
  const count = result?.count ?? 0;

  if (count === 0 && cart.currency !== variantCurrency) {
    await db.update(carts).set({ currency: variantCurrency }).where(eq(carts.id, cart.id));
    return;
  }

  if (cart.currency !== variantCurrency) {
    throw conflict("CART_CURRENCY_CONFLICT", "Cart items must use the same currency");
  }
}

export async function getPurchasableVariant(variantId: string) {
  const [row] = await db
    .select({
      variant: variants,
      product: products,
      inventory: variantInventory,
    })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .leftJoin(variantInventory, eq(variantInventory.variantId, variants.id))
    .where(eq(variants.id, variantId))
    .limit(1);

  if (!row) {
    throw notFound("VARIANT_NOT_FOUND", "Variant not found");
  }

  if (row.product.status !== "active" || !row.variant.active) {
    throw conflict("VARIANT_UNAVAILABLE_CONFLICT", "Variant is not available for purchase");
  }

  if (!row.product.trackInventory) {
    return { ...row, inventory: row.inventory ?? null };
  }

  if (!row.inventory) {
    throw notFound("VARIANT_INVENTORY_NOT_FOUND", "Variant inventory not found");
  }

  return { ...row, inventory: row.inventory };
}

export async function assertVariantQuantityAvailable(
  variantId: string,
  quantity: number,
  options?: { countryCode?: string | null },
) {
  const row = await getPurchasableVariant(variantId);

  if (row.product.kind === "bundle") {
    await assertBundleQuantityAvailable(variantId, quantity);
    return row;
  }

  if (!row.product.trackInventory) {
    return row;
  }

  if (!row.inventory) {
    throw notFound("VARIANT_INVENTORY_NOT_FOUND", "Variant inventory not found");
  }

  if (row.inventory.inventoryPolicy === "deny_when_out_of_stock") {
    const available = row.inventory.quantityOnHand - row.inventory.quantityReserved;

    if (available < quantity) {
      throw conflict("INSUFFICIENT_INVENTORY_CONFLICT", "Insufficient inventory available");
    }
  }

  return row;
}

export async function snapshotForVariant(
  variantId: string,
  options?: { countryCode?: string | null; quantity?: number },
) {
  const row = await getPurchasableVariant(variantId);

  const resolved = await resolveVariantPrice({
    variantId,
    fallbackPrice: row.variant.price,
    fallbackCompareAtPrice: row.variant.compareAtPrice,
    currency: row.variant.currency,
    countryCode: options?.countryCode,
    quantity: options?.quantity,
  });

  const [media] = await db
    .select({ url: productMedia.url })
    .from(productMedia)
    .where(eq(productMedia.productId, row.product.id))
    .orderBy(asc(productMedia.sortOrder), asc(productMedia.createdAt))
    .limit(1);

  const values = await db
    .select({
      attributeName: attributes.name,
      optionName: attributeOptions.name,
    })
    .from(variantAttributeValues)
    .innerJoin(attributes, eq(attributes.id, variantAttributeValues.attributeId))
    .innerJoin(attributeOptions, eq(attributeOptions.id, variantAttributeValues.optionId))
    .where(eq(variantAttributeValues.variantId, variantId))
    .orderBy(asc(attributes.name), asc(attributeOptions.sortOrder));

  return {
    variant: { ...row.variant, price: resolved.price, compareAtPrice: resolved.compareAtPrice },
    product: row.product,
    imageUrl: row.variant.mediaUrl ?? media?.url ?? null,
    variantTitle:
      values.length > 0
        ? values.map((value) => `${value.attributeName}: ${value.optionName}`).join(", ")
        : row.variant.sku,
  };
}

export function variantTracksInventory(product: { trackInventory: boolean }) {
  return product.trackInventory;
}
