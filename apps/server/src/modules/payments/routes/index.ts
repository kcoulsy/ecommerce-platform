import { OpenAPIHono } from "@hono/zod-openapi";
import { validationError } from "../../../lib/api-error";
import { handleStripeWebhookEvent } from "../mutations/handle-stripe-webhook";
import { verifyStripeWebhookPayload } from "../stripe";

export const paymentRoutes = new OpenAPIHono();

paymentRoutes.post("/webhooks/stripe", async (c) => {
  const rawBody = await c.req.text();
  verifyStripeWebhookPayload(rawBody, c.req.header("stripe-signature") ?? null);

  let event: unknown;

  try {
    event = JSON.parse(rawBody);
  } catch {
    throw validationError("Invalid Stripe webhook payload");
  }

  const result = await handleStripeWebhookEvent(
    event as {
      id: string;
      type: string;
      data?: { object?: Record<string, unknown> };
    },
  );

  return c.json({ data: { duplicate: result.duplicate } }, 200);
});
