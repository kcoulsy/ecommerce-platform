import { db } from "@ecommerce-platform/db";
import { customerAddresses, customers, user } from "@ecommerce-platform/db/schema";
import { and, eq } from "drizzle-orm";
import { conflict, notFound } from "../../../lib/api-error";

export function createId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}

export async function assertUserExists(userId: string) {
  const [row] = await db.select().from(user).where(eq(user.id, userId)).limit(1);

  if (!row) {
    throw notFound("USER_NOT_FOUND", "User not found");
  }

  return row;
}

export async function assertCustomerExists(customerId: string) {
  const [customer] = await db.select().from(customers).where(eq(customers.id, customerId)).limit(1);

  if (!customer) {
    throw notFound("CUSTOMER_NOT_FOUND", "Customer not found");
  }

  return customer;
}

export async function assertCustomerAddressExists(customerId: string, addressId: string) {
  const [address] = await db
    .select()
    .from(customerAddresses)
    .where(and(eq(customerAddresses.customerId, customerId), eq(customerAddresses.id, addressId)))
    .limit(1);

  if (!address) {
    throw notFound("CUSTOMER_ADDRESS_NOT_FOUND", "Customer address not found");
  }

  return address;
}

export async function ensureCustomerUserAvailable(userId: string) {
  const [existing] = await db
    .select({ id: customers.id })
    .from(customers)
    .where(eq(customers.userId, userId))
    .limit(1);

  if (existing) {
    throw conflict("CUSTOMER_USER_CONFLICT", "Customer profile already exists for user");
  }
}

export async function clearDefaultAddressFlags(input: {
  customerId: string;
  isDefaultShipping?: boolean;
  isDefaultBilling?: boolean;
}) {
  if (input.isDefaultShipping) {
    await db
      .update(customerAddresses)
      .set({ isDefaultShipping: false })
      .where(eq(customerAddresses.customerId, input.customerId));
  }

  if (input.isDefaultBilling) {
    await db
      .update(customerAddresses)
      .set({ isDefaultBilling: false })
      .where(eq(customerAddresses.customerId, input.customerId));
  }
}
