import { db } from "@ecommerce-platform/db";
import { customers } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { updateCustomerSchema, updateSelfCustomerSchema } from "../schemas";
import { assertCustomerExists } from "./helpers";
import { getCustomerById } from "../queries/get-customer";
import type { z } from "zod";

type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
type UpdateSelfCustomerInput = z.infer<typeof updateSelfCustomerSchema>;

export async function updateCustomer(customerId: string, input: UpdateCustomerInput) {
  await assertCustomerExists(customerId);

  await db
    .update(customers)
    .set(customerPatch(input))
    .where(eq(customers.id, customerId));

  return getCustomerById(customerId);
}

export async function updateSelfCustomer(customerId: string, input: UpdateSelfCustomerInput) {
  await assertCustomerExists(customerId);

  await db
    .update(customers)
    .set(customerPatch(input))
    .where(eq(customers.id, customerId));

  return getCustomerById(customerId);
}

function customerPatch(input: UpdateCustomerInput | UpdateSelfCustomerInput) {
  return {
    ...(input.phone !== undefined ? { phone: input.phone } : {}),
    ...("status" in input && input.status !== undefined ? { status: input.status } : {}),
    ...(input.acceptsMarketingEmail !== undefined
      ? { acceptsMarketingEmail: input.acceptsMarketingEmail }
      : {}),
    ...(input.acceptsMarketingSms !== undefined ? { acceptsMarketingSms: input.acceptsMarketingSms } : {}),
    ...(input.marketingConsentAt !== undefined
      ? { marketingConsentAt: input.marketingConsentAt }
      : {}),
    ...(input.marketingConsentSource !== undefined
      ? { marketingConsentSource: input.marketingConsentSource }
      : {}),
  };
}
