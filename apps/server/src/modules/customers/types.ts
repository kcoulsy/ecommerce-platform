import type { customerAddresses, customers, user } from "@ecommerce-platform/db/schema";
import type { InferSelectModel } from "drizzle-orm";

export type Customer = InferSelectModel<typeof customers>;
export type CustomerAddress = InferSelectModel<typeof customerAddresses>;
export type CustomerUser = Pick<InferSelectModel<typeof user>, "id" | "name" | "email" | "image">;

export type CustomerView = {
  customer: Customer;
  user: CustomerUser;
  addresses: CustomerAddress[];
};
