import { db } from "@ecommerce-platform/db";
import { variantPrices } from "@ecommerce-platform/db/schema";
import { and, desc, eq, gt, isNull, lte, or, sql } from "drizzle-orm";

export type ResolveVariantPriceInput = {
  variantId: string;
  fallbackPrice: number;
  fallbackCompareAtPrice: number | null;
  currency: string;
  countryCode?: string | null;
  quantity?: number;
  at?: Date;
};

export type ResolvedVariantPrice = {
  price: number;
  compareAtPrice: number | null;
  priceRuleId: string | null;
};

export async function resolveVariantPrice(
  input: ResolveVariantPriceInput,
): Promise<ResolvedVariantPrice> {
  const quantity = input.quantity ?? 1;
  const at = input.at ?? new Date();
  const country = input.countryCode?.trim().toUpperCase() ?? null;

  const rules = await db
    .select()
    .from(variantPrices)
    .where(
      and(
        eq(variantPrices.variantId, input.variantId),
        eq(variantPrices.currency, input.currency),
        lte(variantPrices.minQuantity, quantity),
        or(isNull(variantPrices.startsAt), lte(variantPrices.startsAt, at)),
        or(isNull(variantPrices.endsAt), gt(variantPrices.endsAt, at)),
        country
          ? or(isNull(variantPrices.countryCode), eq(variantPrices.countryCode, country))
          : isNull(variantPrices.countryCode),
      ),
    )
    .orderBy(
      desc(variantPrices.priority),
      desc(variantPrices.minQuantity),
      desc(sql`case when ${variantPrices.countryCode} is not null then 1 else 0 end`),
    );

  const match = rules[0];

  if (!match) {
    return {
      price: input.fallbackPrice,
      compareAtPrice: input.fallbackCompareAtPrice,
      priceRuleId: null,
    };
  }

  return {
    price: match.price,
    compareAtPrice: match.compareAtPrice ?? null,
    priceRuleId: match.id,
  };
}
