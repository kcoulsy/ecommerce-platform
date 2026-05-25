import { db } from "@ecommerce-platform/db";
import { customers } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { createCustomerSchema } from "../schemas";
import { assertUserExists, createId, ensureCustomerUserAvailable } from "./helpers";
import { getCustomerById } from "../queries/get-customer";
import { linkMarketingContactToUser, marketingPreferencesForUser } from "../../marketing/mutations";
import type { z } from "zod";

type CreateCustomerInput = z.infer<typeof createCustomerSchema>;

export async function createCustomer(input: CreateCustomerInput) {
  const customerUser = await assertUserExists(input.userId);
  await ensureCustomerUserAvailable(input.userId);
  await linkMarketingContactToUser(customerUser);
  const marketingPreferences = await marketingPreferencesForUser(input.userId);

  const [customer] = await db
    .insert(customers)
    .values({
      id: createId("cus"),
      userId: input.userId,
      phone: input.phone ?? null,
      status: input.status,
      acceptsMarketingEmail:
        input.acceptsMarketingEmail ?? marketingPreferences?.acceptsMarketingEmail ?? false,
      acceptsMarketingSms: input.acceptsMarketingSms ?? marketingPreferences?.acceptsMarketingSms ?? false,
      marketingConsentAt: input.marketingConsentAt ?? marketingPreferences?.marketingConsentAt ?? null,
      marketingConsentSource:
        input.marketingConsentSource ?? marketingPreferences?.marketingConsentSource ?? null,
    })
    .returning();

  return getCustomerById(customer!.id);
}

export async function getOrCreateCustomerForUser(userId: string) {
  const customerUser = await assertUserExists(userId);
  await linkMarketingContactToUser(customerUser);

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
