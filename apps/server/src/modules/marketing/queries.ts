import { db } from "@ecommerce-platform/db";
import { customers, marketingContacts, user } from "@ecommerce-platform/db/schema";
import { and, eq, isNull, like, or, type SQL } from "drizzle-orm";
import { decodeCursor, pageInfoFor } from "../../lib/pagination";
import { notFound } from "../../lib/api-error";
import type { listCrmContactsQuerySchema } from "./schemas";
import type { z } from "zod";

type ListCrmContactsInput = z.infer<typeof listCrmContactsQuerySchema>;
type CrmContact = {
  id: string;
  type: "customer" | "subscriber";
  customerId: string | null;
  marketingContactId: string | null;
  linkedUserId: string | null;
  name: string | null;
  email: string;
  phone: string | null;
  status: string;
  preferences: {
    acceptsMarketingEmail: boolean;
    acceptsMarketingSms: boolean;
    marketingConsentAt: string | null;
    marketingConsentSource: string | null;
  };
  createdAt: Date;
  updatedAt: Date;
};

export async function listCrmContacts(input: ListCrmContactsInput) {
  const cursor = decodeCursor(input.cursor);
  const contacts: CrmContact[] = [];

  if (input.type !== "subscriber") {
    const customerConditions: SQL[] = [];

    if (typeof input.marketingOptIn === "boolean") {
      customerConditions.push(eq(customers.acceptsMarketingEmail, input.marketingOptIn));
    }

    if (input.search) {
      const term = `%${input.search}%`;
      const searchCondition = or(like(user.email, term), like(user.name, term), like(customers.phone, term));
      if (searchCondition) {
        customerConditions.push(searchCondition);
      }
    }

    const rows = await db
      .select({ customer: customers, user })
      .from(customers)
      .innerJoin(user, eq(user.id, customers.userId))
      .where(customerConditions.length > 0 ? and(...customerConditions) : undefined);

    contacts.push(...rows.map(({ customer, user }) => mapCustomerContact(customer, user)));
  }

  if (input.type !== "customer") {
    const subscriberConditions: SQL[] = [isNull(marketingContacts.userId)];

    if (typeof input.marketingOptIn === "boolean") {
      subscriberConditions.push(eq(marketingContacts.acceptsMarketingEmail, input.marketingOptIn));
    }

    if (input.search) {
      const term = `%${input.search}%`;
      const searchCondition = or(
        like(marketingContacts.email, term),
        like(marketingContacts.name, term),
        like(marketingContacts.phone, term),
      );
      if (searchCondition) {
        subscriberConditions.push(searchCondition);
      }
    }

    const rows = await db
      .select()
      .from(marketingContacts)
      .where(and(...subscriberConditions));

    contacts.push(...rows.map(mapSubscriberContact));
  }

  const sorted = contacts
    .filter((contact) => {
      if (!cursor) {
        return true;
      }

      return (
        contact.createdAt < cursor.createdAt ||
        (contact.createdAt.getTime() === cursor.createdAt.getTime() && contact.id < cursor.id)
      );
    })
    .sort((a, b) => {
      const createdDiff = b.createdAt.getTime() - a.createdAt.getTime();
      return createdDiff === 0 ? b.id.localeCompare(a.id) : createdDiff;
    });

  const page = pageInfoFor(sorted, input.limit);

  return {
    data: page.data.map(serializeCrmContact),
    pageInfo: page.pageInfo,
  };
}

export async function getSubscriberContactById(contactId: string) {
  const [contact] = await db
    .select()
    .from(marketingContacts)
    .where(eq(marketingContacts.id, contactId))
    .limit(1);

  if (!contact || contact.userId) {
    throw notFound("CRM_CONTACT_NOT_FOUND", "CRM contact not found");
  }

  return serializeCrmContact(mapSubscriberContact(contact));
}

function mapCustomerContact(
  customer: typeof customers.$inferSelect,
  customerUser: typeof user.$inferSelect,
): CrmContact {
  return {
    id: customer.id,
    type: "customer",
    customerId: customer.id,
    marketingContactId: null,
    linkedUserId: customer.userId,
    name: customerUser.name,
    email: customerUser.email,
    phone: customer.phone,
    status: customer.status,
    preferences: {
      acceptsMarketingEmail: customer.acceptsMarketingEmail,
      acceptsMarketingSms: customer.acceptsMarketingSms,
      marketingConsentAt: customer.marketingConsentAt?.toISOString() ?? null,
      marketingConsentSource: customer.marketingConsentSource,
    },
    createdAt: customer.createdAt,
    updatedAt: customer.updatedAt,
  };
}

function mapSubscriberContact(contact: typeof marketingContacts.$inferSelect): CrmContact {
  return {
    id: contact.id,
    type: "subscriber",
    customerId: null,
    marketingContactId: contact.id,
    linkedUserId: contact.userId,
    name: contact.name,
    email: contact.email,
    phone: contact.phone,
    status: "subscriber",
    preferences: {
      acceptsMarketingEmail: contact.acceptsMarketingEmail,
      acceptsMarketingSms: contact.acceptsMarketingSms,
      marketingConsentAt: contact.marketingConsentAt?.toISOString() ?? null,
      marketingConsentSource: contact.marketingConsentSource,
    },
    createdAt: contact.createdAt,
    updatedAt: contact.updatedAt,
  };
}

function serializeCrmContact(contact: CrmContact) {
  return {
    ...contact,
    createdAt: contact.createdAt.toISOString(),
    updatedAt: contact.updatedAt.toISOString(),
  };
}
