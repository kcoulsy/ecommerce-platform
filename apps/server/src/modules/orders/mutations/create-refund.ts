import { db } from "@ecommerce-platform/db";
import {
  inventoryAdjustments,
  orderEvents,
  orderItems,
  orders,
  refundItems,
  refunds,
  variantInventory,
} from "@ecommerce-platform/db/schema";
import { eq, sql } from "drizzle-orm";
import { conflict } from "../../../lib/api-error";
import { createStripeRefund } from "../../payments/stripe";
import { getOrderById } from "../queries/get-order";
import type { createRefundSchema } from "../schemas";
import { createOrderId } from "./helpers";
import type { z } from "zod";

type CreateRefundInput = z.infer<typeof createRefundSchema>;

export async function createRefund(
  orderId: string,
  input: CreateRefundInput,
  options: { actorId?: string | null } = {},
) {
  const order = await getOrderById(orderId);

  if (order.paymentStatus !== "paid" && order.paymentStatus !== "partially_refunded") {
    throw conflict("REFUND_STATUS_CONFLICT", "Order payment status is not refundable");
  }

  if (!order.paymentIntentId) {
    throw conflict("REFUND_PAYMENT_CONFLICT", "Order is missing a payment intent");
  }

  const idempotencyKey = input.idempotencyKey ?? `order:${orderId}:refund:${crypto.randomUUID()}`;
  const [existing] = await db
    .select()
    .from(refunds)
    .where(eq(refunds.idempotencyKey, idempotencyKey))
    .limit(1);

  if (existing) {
    return getOrderById(orderId);
  }

  const requested = aggregateRefundItems(input.items);
  const currentItems = order.items;
  const refundLines: {
    orderItem: (typeof order.items)[number];
    quantity: number;
    amount: number;
    restock: boolean;
  }[] = [];

  for (const [orderItemId, itemInput] of requested) {
    const orderItem = currentItems.find((item) => item.id === orderItemId);

    if (!orderItem) {
      throw conflict("REFUND_ITEM_CONFLICT", "Refund item does not belong to order");
    }

    if (orderItem.quantityRefunded + itemInput.quantity > orderItem.quantity) {
      throw conflict("REFUND_QUANTITY_CONFLICT", "Refund quantity exceeds order item quantity");
    }

    refundLines.push({
      orderItem,
      quantity: itemInput.quantity,
      amount: itemInput.amount ?? itemInput.quantity * orderItem.unitPrice,
      restock: itemInput.restock ?? input.restock,
    });
  }

  const refundAmount = refundLines.reduce((total, item) => total + item.amount, 0);

  if (refundAmount <= 0) {
    throw conflict("REFUND_AMOUNT_CONFLICT", "Refund amount must be positive");
  }

  const providerRefund = await createStripeRefund({
    paymentIntentId: order.paymentIntentId,
    amount: refundAmount,
    idempotencyKey,
    reason: input.reason,
  });

  await db.transaction(async (tx) => {
    const refundId = createOrderId("ref");

    await tx.insert(refunds).values({
      id: refundId,
      orderId,
      provider: order.paymentProvider ?? "stripe",
      providerRefundId: providerRefund.id,
      amount: refundAmount,
      currency: order.currency,
      status: providerRefund.status,
      reason: input.reason ?? null,
      restock: input.restock,
      idempotencyKey,
    });

    for (const line of refundLines) {
      await tx.insert(refundItems).values({
        id: createOrderId("refi"),
        refundId,
        orderItemId: line.orderItem.id,
        quantity: line.quantity,
        amount: line.amount,
        restock: line.restock,
      });

      await tx
        .update(orderItems)
        .set({
          quantityRefunded: sql`${orderItems.quantityRefunded} + ${line.quantity}`,
        })
        .where(eq(orderItems.id, line.orderItem.id));

      if (line.restock) {
        const [before] = await tx
          .select()
          .from(variantInventory)
          .where(eq(variantInventory.variantId, line.orderItem.variantId))
          .limit(1);
        const beforeOnHand = before?.quantityOnHand ?? 0;

        await tx
          .update(variantInventory)
          .set({
            quantityOnHand: sql`${variantInventory.quantityOnHand} + ${line.quantity}`,
          })
          .where(eq(variantInventory.variantId, line.orderItem.variantId));

        await tx.insert(inventoryAdjustments).values({
          id: createOrderId("iadj"),
          variantId: line.orderItem.variantId,
          delta: line.quantity,
          reason: "refund_restock",
          note: input.reason ?? null,
          actorId: options.actorId ?? null,
          quantityOnHandBefore: beforeOnHand,
          quantityOnHandAfter: beforeOnHand + line.quantity,
        });
      }
    }

    const refreshedItems = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    const refundedQuantity = refreshedItems.reduce((total, item) => total + item.quantityRefunded, 0);
    const orderedQuantity = refreshedItems.reduce((total, item) => total + item.quantity, 0);
    const paymentStatus = refundedQuantity >= orderedQuantity ? "refunded" : "partially_refunded";

    await tx
      .update(orders)
      .set({
        paymentStatus,
        status: paymentStatus === "refunded" ? "refunded" : order.status,
      })
      .where(eq(orders.id, orderId));

    await tx.insert(orderEvents).values({
      id: createOrderId("oevt"),
      orderId,
      type: "refund.succeeded",
      actorId: options.actorId ?? null,
      metadata: {
        refundId,
        amount: refundAmount,
        restock: input.restock,
        providerRefundId: providerRefund.id,
      },
    });
  });

  return getOrderById(orderId);
}

function aggregateRefundItems(items: CreateRefundInput["items"]) {
  const requestedItems = new Map<
    string,
    { quantity: number; amount?: number; restock?: boolean }
  >();

  for (const item of items) {
    const current = requestedItems.get(item.orderItemId);
    requestedItems.set(item.orderItemId, {
      quantity: (current?.quantity ?? 0) + item.quantity,
      amount:
        item.amount === undefined && current?.amount === undefined
          ? undefined
          : (current?.amount ?? 0) + (item.amount ?? 0),
      restock: item.restock ?? current?.restock,
    });
  }

  return requestedItems;
}
