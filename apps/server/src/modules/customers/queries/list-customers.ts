import { db } from "@ecommerce-platform/db";
import { customers, user } from "@ecommerce-platform/db/schema";
import { and, desc, eq, like, lt, or } from "drizzle-orm";
import { decodeCursor, pageInfoFor } from "../../../lib/pagination";
import { listCustomerAddresses } from "./get-customer";
import type { listCustomersQuerySchema } from "../schemas";
import type { z } from "zod";

type ListCustomersInput = z.infer<typeof listCustomersQuerySchema>;

export async function listCustomers(input: ListCustomersInput) {
  const cursor = decodeCursor(input.cursor);
  const conditions = [];

  if (input.status) {
    conditions.push(eq(customers.status, input.status));
  }

  if (typeof input.marketingOptIn === "boolean") {
    conditions.push(eq(customers.acceptsMarketingEmail, input.marketingOptIn));
  }

  if (input.search) {
    const term = `%${input.search}%`;
    conditions.push(or(like(user.email, term), like(user.name, term)));
  }

  if (cursor) {
    conditions.push(
      or(
        lt(customers.createdAt, cursor.createdAt),
        and(eq(customers.createdAt, cursor.createdAt), lt(customers.id, cursor.id)),
      ),
    );
  }

  const rows = await db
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
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(customers.createdAt), desc(customers.id))
    .limit(input.limit + 1);

  const page = pageInfoFor(
    rows.map((row) => ({ ...row, id: row.customer.id, createdAt: row.customer.createdAt })),
    input.limit,
  );

  return {
    data: await Promise.all(
      page.data.map(async ({ id: _id, createdAt: _createdAt, ...row }) => ({
        ...row,
        addresses: await listCustomerAddresses(row.customer.id),
      })),
    ),
    pageInfo: page.pageInfo,
  };
}
