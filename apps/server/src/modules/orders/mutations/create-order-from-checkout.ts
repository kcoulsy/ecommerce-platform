import { db } from "@ecommerce-platform/db";
import {
  carts,
  checkoutSessions,
  customers,
  inventoryReservations,
  orderEvents,
  orderItems,
  orders,
  variantInventory,
} from "@ecommerce-platform/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { conflict } from "../../../lib/api-error";
import type { CheckoutSessionView } from "../../checkout/types";
import { getOrderByCheckoutSessionId, getOrderById } from "../queries/get-order";
import { createOrderId, createOrderNumber } from "./helpers";

type CompleteCheckoutInput = {
  paymentProvider: string;
  paymentIntentId: string;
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

  assertCheckoutSessionCanBecomeOrder(session, input);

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
      if (!item.reservationId) {
        throw conflict(
          "CHECKOUT_SESSION_RESERVATION_CONFLICT",
          "Checkout session item is missing an inventory reservation",
        );
      }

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
    }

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

function assertCheckoutSessionCanBecomeOrder(
  session: CheckoutSessionView,
  input: CompleteCheckoutInput,
) {
  if (session.expiresAt <= new Date()) {
    throw conflict("CHECKOUT_SESSION_EXPIRED_CONFLICT", "Checkout session has expired");
  }

  if (!["payment_required", "payment_processing"].includes(session.status)) {
    throw conflict(
      "CHECKOUT_SESSION_STATUS_CONFLICT",
      "Checkout session is not ready to be completed",
    );
  }

  if (session.paymentIntentId && session.paymentIntentId !== input.paymentIntentId) {
    throw conflict("PAYMENT_INTENT_CONFLICT", "Payment intent does not match checkout session");
  }

  if (session.items.length === 0) {
    throw conflict("EMPTY_CHECKOUT_SESSION_CONFLICT", "Checkout session must contain items");
  }
}
