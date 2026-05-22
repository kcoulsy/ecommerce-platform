import { db } from "@ecommerce-platform/db";
import { customerAddresses, customers, user } from "@ecommerce-platform/db/schema";
import { asc, eq } from "drizzle-orm";
import { notFound } from "../../../lib/api-error";
import type { CustomerView } from "../types";

export async function getCustomerById(customerId: string): Promise<CustomerView> {
  const [row] = await db
    .select({
      customer: customers,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
      },
    })
    .from(customers)
    .innerJoin(user, eq(user.id, customers.userId))
    .where(eq(customers.id, customerId))
    .limit(1);

  if (!row) {
    throw notFound("CUSTOMER_NOT_FOUND", "Customer not found");
  }

  return hydrateCustomer(row);
}

export async function getCustomerByUserId(userId: string): Promise<CustomerView> {
  const [row] = await db
    .select({
      customer: customers,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
      },
    })
    .from(customers)
    .innerJoin(user, eq(user.id, customers.userId))
    .where(eq(customers.userId, userId))
    .limit(1);

  if (!row) {
    throw notFound("CUSTOMER_NOT_FOUND", "Customer not found");
  }

  return hydrateCustomer(row);
}

export async function listCustomerAddresses(customerId: string) {
  return db
    .select()
    .from(customerAddresses)
    .where(eq(customerAddresses.customerId, customerId))
    .orderBy(asc(customerAddresses.createdAt), asc(customerAddresses.id));
}

async function hydrateCustomer(row: Omit<CustomerView, "addresses">): Promise<CustomerView> {
  return {
    ...row,
    addresses: await listCustomerAddresses(row.customer.id),
  };
}
