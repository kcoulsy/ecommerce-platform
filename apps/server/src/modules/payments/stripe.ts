import { env } from "@ecommerce-platform/env/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { conflict, forbidden } from "../../lib/api-error";
import type { PaymentIntentResult } from "./types";

type CreatePaymentIntentInput = {
  amount: number;
  currency: string;
  idempotencyKey: string;
  metadata: Record<string, string>;
};

export async function createStripePaymentIntent(
  input: CreatePaymentIntentInput,
): Promise<PaymentIntentResult> {
  if (env.NODE_ENV === "test" || !env.STRIPE_SECRET_KEY) {
    const id = `pi_stub_${crypto.randomUUID().replaceAll("-", "")}`;

    return {
      provider: "stripe",
      id,
      clientSecret: `${id}_secret_stub`,
      status: "requires_payment_method",
    };
  }

  const body = new URLSearchParams();
  body.set("amount", String(input.amount));
  body.set("currency", input.currency.toLowerCase());
  body.set("automatic_payment_methods[enabled]", "true");

  for (const [key, value] of Object.entries(input.metadata)) {
    body.set(`metadata[${key}]`, value);
  }

  const response = await fetch("https://api.stripe.com/v1/payment_intents", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      "content-type": "application/x-www-form-urlencoded",
      "idempotency-key": input.idempotencyKey,
    },
    body,
  });

  const json = (await response.json()) as {
    id?: string;
    client_secret?: string | null;
    status?: string;
    error?: { message?: string };
  };

  if (!response.ok || !json.id) {
    throw conflict(
      "PAYMENT_PROVIDER_CONFLICT",
      json.error?.message ?? "Payment provider rejected the payment intent",
    );
  }

  return {
    provider: "stripe",
    id: json.id,
    clientSecret: json.client_secret ?? null,
    status: json.status ?? "requires_payment_method",
  };
}

export async function createStripeRefund(input: {
  paymentIntentId: string;
  amount: number;
  idempotencyKey: string;
  reason?: string | null;
}) {
  if (env.NODE_ENV === "test" || !env.STRIPE_SECRET_KEY) {
    return {
      id: `re_stub_${crypto.randomUUID().replaceAll("-", "")}`,
      status: "succeeded",
    };
  }

  const body = new URLSearchParams();
  body.set("payment_intent", input.paymentIntentId);
  body.set("amount", String(input.amount));

  if (input.reason) {
    body.set("metadata[reason]", input.reason);
  }

  const response = await fetch("https://api.stripe.com/v1/refunds", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      "content-type": "application/x-www-form-urlencoded",
      "idempotency-key": input.idempotencyKey,
    },
    body,
  });

  const json = (await response.json()) as {
    id?: string;
    status?: string;
    error?: { message?: string };
  };

  if (!response.ok || !json.id) {
    throw conflict(
      "PAYMENT_PROVIDER_CONFLICT",
      json.error?.message ?? "Payment provider rejected the refund",
    );
  }

  return { id: json.id, status: json.status ?? "pending" };
}

export function verifyStripeWebhookPayload(rawBody: string, signatureHeader: string | null) {
  if (env.NODE_ENV === "test" && signatureHeader === "test-valid-signature") {
    return;
  }

  if (!env.STRIPE_WEBHOOK_SECRET || !signatureHeader) {
    throw forbidden("Stripe webhook signature is required");
  }

  const parts = Object.fromEntries(
    signatureHeader.split(",").map((part) => {
      const [key, value] = part.split("=");
      return [key, value];
    }),
  );
  const timestamp = parts.t;
  const signature = parts.v1;

  if (!timestamp || !signature) {
    throw forbidden("Invalid Stripe webhook signature");
  }

  const expected = createHmac("sha256", env.STRIPE_WEBHOOK_SECRET)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");

  const actualBuffer = Buffer.from(signature, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");

  if (
    actualBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(actualBuffer, expectedBuffer)
  ) {
    throw forbidden("Invalid Stripe webhook signature");
  }
}
