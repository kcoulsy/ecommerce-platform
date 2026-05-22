import { db } from "@ecommerce-platform/db";
import { customerAddresses } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";
import { listCustomerAddresses } from "../queries/get-customer";
import { updateCustomerAddressSchema, upsertCustomerAddressSchema } from "../schemas";
import {
  assertCustomerAddressExists,
  assertCustomerExists,
  clearDefaultAddressFlags,
  createId,
} from "./helpers";
import type { z } from "zod";

type CreateCustomerAddressInput = z.infer<typeof upsertCustomerAddressSchema>;
type UpdateCustomerAddressInput = z.infer<typeof updateCustomerAddressSchema>;

export async function createCustomerAddress(customerId: string, input: CreateCustomerAddressInput) {
  await assertCustomerExists(customerId);
  await clearDefaultAddressFlags({
    customerId,
    isDefaultShipping: input.isDefaultShipping,
    isDefaultBilling: input.isDefaultBilling,
  });

  const [address] = await db
    .insert(customerAddresses)
    .values({
      id: createId("addr"),
      customerId,
      type: input.type,
      fullName: input.fullName,
      company: input.company ?? null,
      phone: input.phone ?? null,
      line1: input.line1,
      line2: input.line2 ?? null,
      city: input.city,
      region: input.region ?? null,
      postalCode: input.postalCode ?? null,
      countryCode: input.countryCode.toUpperCase(),
      isDefaultShipping: input.isDefaultShipping,
      isDefaultBilling: input.isDefaultBilling,
    })
    .returning();

  return address!;
}

export async function updateCustomerAddress(
  customerId: string,
  addressId: string,
  input: UpdateCustomerAddressInput,
) {
  await assertCustomerAddressExists(customerId, addressId);
  await clearDefaultAddressFlags({
    customerId,
    isDefaultShipping: input.isDefaultShipping,
    isDefaultBilling: input.isDefaultBilling,
  });

  await db
    .update(customerAddresses)
    .set(addressValues(input))
    .where(eq(customerAddresses.id, addressId));

  return assertCustomerAddressExists(customerId, addressId);
}

export async function deleteCustomerAddress(customerId: string, addressId: string) {
  const address = await assertCustomerAddressExists(customerId, addressId);

  await db.delete(customerAddresses).where(eq(customerAddresses.id, addressId));

  return address;
}

export { listCustomerAddresses };

function addressValues(input: CreateCustomerAddressInput | UpdateCustomerAddressInput) {
  return {
    ...(input.type !== undefined ? { type: input.type } : {}),
    ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
    ...(input.company !== undefined ? { company: input.company } : {}),
    ...(input.phone !== undefined ? { phone: input.phone } : {}),
    ...(input.line1 !== undefined ? { line1: input.line1 } : {}),
    ...(input.line2 !== undefined ? { line2: input.line2 } : {}),
    ...(input.city !== undefined ? { city: input.city } : {}),
    ...(input.region !== undefined ? { region: input.region } : {}),
    ...(input.postalCode !== undefined ? { postalCode: input.postalCode } : {}),
    ...(input.countryCode !== undefined ? { countryCode: input.countryCode.toUpperCase() } : {}),
    ...(input.isDefaultShipping !== undefined
      ? { isDefaultShipping: input.isDefaultShipping }
      : {}),
    ...(input.isDefaultBilling !== undefined ? { isDefaultBilling: input.isDefaultBilling } : {}),
  };
}
