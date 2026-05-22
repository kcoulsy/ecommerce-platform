import { db } from "@ecommerce-platform/db";
import { customers } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { createCustomerSchema } from "../schemas";
import { assertUserExists, createId, ensureCustomerUserAvailable } from "./helpers";
import { getCustomerById } from "../queries/get-customer";
import type { z } from "zod";

type CreateCustomerInput = z.infer<typeof createCustomerSchema>;

export async function createCustomer(input: CreateCustomerInput) {
  await assertUserExists(input.userId);
  await ensureCustomerUserAvailable(input.userId);

  const [customer] = await db
    .insert(customers)
    .values({
      id: createId("cus"),
      userId: input.userId,
      phone: input.phone ?? null,
      status: input.status,
      acceptsMarketingEmail: input.acceptsMarketingEmail ?? false,
      acceptsMarketingSms: input.acceptsMarketingSms ?? false,
      marketingConsentAt: input.marketingConsentAt ?? null,
      marketingConsentSource: input.marketingConsentSource ?? null,
    })
    .returning();

  return getCustomerById(customer!.id);
}

export async function getOrCreateCustomerForUser(userId: string) {
  const [existing] = await db
    .select({ id: customers.id })
    .from(customers)
    .where(eq(customers.userId, userId))
    .limit(1);

  if (existing) {
    return getCustomerById(existing.id);
  }

  return createCustomer({ userId, status: "active" });
}
