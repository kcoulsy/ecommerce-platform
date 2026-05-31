import { db } from "@ecommerce-platform/db";
import { variantPrices } from "@ecommerce-platform/db/schema";
import { eq } from "drizzle-orm";

export type VariantPriceInput = {
  currency: string;
  countryCode?: string | null;
  minQuantity?: number;
  price: number;
  compareAtPrice?: number | null;
  startsAt?: Date | null;
  endsAt?: Date | null;
  priority?: number;
};

export async function replaceVariantPrices(variantId: string, prices: VariantPriceInput[]) {
  await db.transaction(async (tx) => {
    await tx.delete(variantPrices).where(eq(variantPrices.variantId, variantId));

    if (prices.length === 0) {
      return;
    }

    await tx.insert(variantPrices).values(
      prices.map((rule) => ({
        id: `vprice_${crypto.randomUUID().replaceAll("-", "")}`,
        variantId,
        currency: rule.currency,
        countryCode: rule.countryCode?.trim().toUpperCase() ?? null,
        minQuantity: rule.minQuantity ?? 1,
        price: rule.price,
        compareAtPrice: rule.compareAtPrice ?? null,
        startsAt: rule.startsAt ?? null,
        endsAt: rule.endsAt ?? null,
        priority: rule.priority ?? 0,
      })),
    );
  });
}
