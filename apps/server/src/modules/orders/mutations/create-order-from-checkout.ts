import { db } from "@ecommerce-platform/db";
import {
  carts,
  checkoutSessions,
  customers,
  inventoryReservations,
  orderEvents,
  orderItems,
  orders,
  paymentAttempts,
  products,
  promotionCoupons,
  promotions,
  variantInventory,
  variants,
} from "@ecommerce-platform/db/schema";
import { commitBundleComponentInventory } from "../../catalog/bundles";
import { grantDigitalEntitlementsForOrder } from "../../catalog/digital-entitlements";
import { and, eq, sql } from "drizzle-orm";
import { conflict } from "../../../lib/api-error";
import { assertCheckoutSessionCanBecomeOrder } from "../../checkout/mutations/helpers";
import type { CheckoutSessionView } from "../../checkout/types";
import { getOrderByCheckoutSessionId, getOrderById } from "../queries/get-order";
import { createOrderId, createOrderNumber } from "./helpers";

type CompleteCheckoutInput = {
  paymentProvider: string;
  paymentIntentId: string;
  verifiedPaymentStatus: "paid";
  idempotencyKey?: string;
};

export async function createOrderFromCheckoutSession(
  session: CheckoutSessionView,
  input: CompleteCheckoutInput,
) {
  const existingForCheckout = await getOrderByCheckoutSessionId(session.id);

  if (existingForCheckout) {
    return existingForCheckout;
  }

  if (input.idempotencyKey) {
    const existingForKey = await getOrderByPaymentIdempotencyKey(input.idempotencyKey);

    if (existingForKey) {
      return existingForKey;
    }
  }

  assertTrustedPaidConfirmation(input);
  assertCheckoutSessionCanBecomeOrder(session);

  if (session.paymentIntentId !== input.paymentIntentId) {
    throw conflict("PAYMENT_INTENT_CONFLICT", "Payment intent does not match checkout session");
  }

  const orderId = createOrderId("ord");
  const orderNumber = createOrderNumber();
  const customerId = session.userId ? await findCustomerIdForUser(session.userId) : null;
  const paymentIdempotencyKey = input.idempotencyKey ?? `checkout:${session.id}:complete`;

  await db.transaction(async (tx) => {
    await tx.insert(orders).values({
      id: orderId,
      orderNumber,
      checkoutSessionId: session.id,
      cartId: session.cartId,
      userId: session.userId,
      customerId,
      status: "paid",
      paymentStatus: "paid",
      fulfillmentStatus: "unfulfilled",
      currency: session.currency,
      couponCode: session.couponCode,
      shippingAddress: session.shippingAddress,
      shippingMethod: session.shippingMethod,
      subtotal: session.subtotal,
      discountTotal: session.discountTotal,
      shippingTotal: session.shippingTotal,
      taxTotal: session.taxTotal,
      total: session.total,
      paymentProvider: input.paymentProvider,
      paymentIntentId: input.paymentIntentId,
      paymentIdempotencyKey,
    });

    await tx.insert(orderItems).values(
      session.items.map((item) => ({
        id: createOrderId("ordi"),
        orderId,
        checkoutSessionItemId: item.id,
        variantId: item.variantId,
        reservationId: item.reservationId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        currency: item.currency,
        productName: item.productName,
        productSlug: item.productSlug,
        variantSku: item.variantSku,
        variantTitle: item.variantTitle,
        imageUrl: item.imageUrl,
      })),
    );

    for (const item of session.items) {
      const [line] = await tx
        .select({
          kind: products.kind,
          trackInventory: products.trackInventory,
        })
        .from(variants)
        .innerJoin(products, eq(products.id, variants.productId))
        .where(eq(variants.id, item.variantId))
        .limit(1);

      if (item.reservationId) {
        const [reservation] = await tx
          .update(inventoryReservations)
          .set({
            status: "committed",
            orderId,
          })
          .where(
            and(
              eq(inventoryReservations.id, item.reservationId),
              eq(inventoryReservations.status, "reserved"),
            ),
          )
          .returning();

        if (!reservation) {
          throw conflict(
            "INVENTORY_RESERVATION_CONFLICT",
            "Inventory reservation is no longer available",
          );
        }

        await tx
          .update(variantInventory)
          .set({
            quantityReserved: sql`max(${variantInventory.quantityReserved} - ${item.quantity}, 0)`,
            quantityOnHand: sql`${variantInventory.quantityOnHand} - ${item.quantity}`,
          })
          .where(eq(variantInventory.variantId, item.variantId));
      } else if (line?.kind === "bundle") {
        await commitBundleComponentInventory(item.variantId, item.quantity, tx);
      } else if (line?.trackInventory) {
        throw conflict(
          "CHECKOUT_SESSION_RESERVATION_CONFLICT",
          "Checkout session item is missing an inventory reservation",
        );
      }
    }

    await grantDigitalEntitlementsForOrder(orderId, session.userId, tx);

    await tx
      .update(checkoutSessions)
      .set({
        status: "completed",
        paymentProvider: input.paymentProvider,
        paymentIntentId: input.paymentIntentId,
        paymentIdempotencyKey,
      })
      .where(eq(checkoutSessions.id, session.id));

    await tx.update(carts).set({ status: "completed" }).where(eq(carts.id, session.cartId));

    await tx
      .update(paymentAttempts)
      .set({ orderId, status: "succeeded" })
      .where(eq(paymentAttempts.providerPaymentIntentId, input.paymentIntentId));

    if (session.couponCode) {
      const [coupon] = await tx
        .select()
        .from(promotionCoupons)
        .where(eq(promotionCoupons.code, session.couponCode))
        .limit(1);

      if (coupon) {
        await tx
          .update(promotionCoupons)
          .set({ usageCount: sql`${promotionCoupons.usageCount} + 1` })
          .where(eq(promotionCoupons.id, coupon.id));
        await tx
          .update(promotions)
          .set({ usageCount: sql`${promotions.usageCount} + 1` })
          .where(eq(promotions.id, coupon.promotionId));
      }
    }

    await tx.insert(orderEvents).values({
      id: createOrderId("oevt"),
      orderId,
      type: "order.created",
      metadata: {
        checkoutSessionId: session.id,
        paymentProvider: input.paymentProvider,
        paymentIntentId: input.paymentIntentId,
      },
    });
  });

  return getOrderById(orderId);
}

async function getOrderByPaymentIdempotencyKey(idempotencyKey: string) {
  const [order] = await db
    .select({ id: orders.id })
    .from(orders)
    .where(eq(orders.paymentIdempotencyKey, idempotencyKey))
    .limit(1);

  return order ? getOrderById(order.id) : null;
}

async function findCustomerIdForUser(userId: string) {
  const [customer] = await db
    .select({ id: customers.id })
    .from(customers)
    .where(eq(customers.userId, userId))
    .limit(1);

  return customer?.id ?? null;
}

function assertTrustedPaidConfirmation(input: CompleteCheckoutInput) {
  if (input.verifiedPaymentStatus !== "paid") {
    throw conflict("PAYMENT_NOT_VERIFIED_CONFLICT", "Payment has not been verified as paid");
  }
}
