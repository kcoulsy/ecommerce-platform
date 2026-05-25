import { db } from "@ecommerce-platform/db";
import { customers, marketingContacts, user } from "@ecommerce-platform/db/schema";
import { eq, sql } from "drizzle-orm";
import { createId } from "../customers/mutations/helpers";
import type { subscribeNewsletterSchema } from "./schemas";
import type { z } from "zod";

type SubscribeNewsletterInput = z.infer<typeof subscribeNewsletterSchema>;
type LinkableUser = {
  id: string;
  email: string;
  name?: string | null;
};

export function normalizeMarketingEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function subscribeToNewsletter(input: SubscribeNewsletterInput) {
  const email = input.email.trim();
  const normalizedEmail = normalizeMarketingEmail(email);
  const now = new Date();

  const [existingUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(sql`lower(${user.email}) = ${normalizedEmail}`)
    .limit(1);

  await db
    .insert(marketingContacts)
    .values({
      id: createId("mkt"),
      email,
      normalizedEmail,
      userId: existingUser?.id ?? null,
      acceptsMarketingEmail: true,
      acceptsMarketingSms: false,
      marketingConsentAt: now,
      marketingConsentSource: "footer",
    })
    .onConflictDoUpdate({
      target: marketingContacts.normalizedEmail,
      set: {
        email,
        userId: existingUser?.id ?? undefined,
        acceptsMarketingEmail: true,
        marketingConsentAt: now,
        marketingConsentSource: "footer",
        updatedAt: now,
      },
    });

  if (existingUser) {
    await copyMarketingConsentToCustomer(existingUser.id);
  }

  return { ok: true };
}

export async function linkMarketingContactToUser(linkableUser: LinkableUser) {
  const normalizedEmail = normalizeMarketingEmail(linkableUser.email);
  const now = new Date();

  const [contact] = await db
    .update(marketingContacts)
    .set({
      userId: linkableUser.id,
      name: linkableUser.name ?? undefined,
      updatedAt: now,
    })
    .where(eq(marketingContacts.normalizedEmail, normalizedEmail))
    .returning();

  if (contact) {
    await copyMarketingConsentToCustomer(linkableUser.id);
  }

  return contact;
}

export async function marketingPreferencesForUser(userId: string) {
  const [contact] = await db
    .select()
    .from(marketingContacts)
    .where(eq(marketingContacts.userId, userId))
    .limit(1);

  if (!contact?.acceptsMarketingEmail) {
    return null;
  }

  return {
    acceptsMarketingEmail: true,
    acceptsMarketingSms: contact.acceptsMarketingSms,
    marketingConsentAt: contact.marketingConsentAt,
    marketingConsentSource: contact.marketingConsentSource,
  };
}

async function copyMarketingConsentToCustomer(userId: string) {
  const preferences = await marketingPreferencesForUser(userId);

  if (!preferences) {
    return;
  }

  await db
    .update(customers)
    .set({
      acceptsMarketingEmail: preferences.acceptsMarketingEmail,
      acceptsMarketingSms: preferences.acceptsMarketingSms,
      marketingConsentAt: preferences.marketingConsentAt,
      marketingConsentSource: preferences.marketingConsentSource,
    })
    .where(eq(customers.userId, userId));
}
