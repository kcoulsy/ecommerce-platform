export function amountToCents(value: string) {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  return Math.round(Number(trimmed) * 100);
}

export function centsToAmount(value: number) {
  return (value / 100).toFixed(2);
}

export function toOptionalInteger(value: string, fallback?: number) {
  const trimmed = value.trim();
  if (!trimmed && fallback !== undefined) return fallback;
  if (!trimmed) return undefined;
  const number = Number(trimmed);
  return Number.isInteger(number) && number >= 0 ? number : null;
}

export type ProductKind = "physical" | "digital" | "service" | "bundle";

export function defaultFlagsForKind(kind: ProductKind) {
  switch (kind) {
    case "digital":
    case "service":
      return { requiresShipping: false, trackInventory: false };
    case "bundle":
      return { requiresShipping: true, trackInventory: false };
    default:
      return { requiresShipping: true, trackInventory: true };
  }
}

export type VariantPriceRuleFormValue = {
  currency: string;
  countryCode: string;
  minQuantity: string;
  price: string;
  compareAtPrice: string;
  startsAt: string;
  endsAt: string;
  priority: string;
};

export type BundleComponentFormValue = {
  componentVariantId: string;
  quantity: string;
  componentSku?: string | null;
  componentProductName?: string | null;
};

export type DigitalAssetFormValue = {
  name: string;
  url: string;
  deliveryType: "download" | "url" | "license";
  maxDownloads: string;
};

export function emptyPriceRule(currency = "USD"): VariantPriceRuleFormValue {
  return {
    currency,
    countryCode: "",
    minQuantity: "1",
    price: "",
    compareAtPrice: "",
    startsAt: "",
    endsAt: "",
    priority: "0",
  };
}

export function priceRuleToPayload(rule: VariantPriceRuleFormValue) {
  const price = amountToCents(rule.price);
  if (price == null) return null;

  return {
    currency: rule.currency.trim().toUpperCase(),
    countryCode: rule.countryCode.trim() ? rule.countryCode.trim().toUpperCase() : undefined,
    minQuantity: toOptionalInteger(rule.minQuantity, 1) ?? 1,
    price,
    compareAtPrice: rule.compareAtPrice.trim() ? amountToCents(rule.compareAtPrice) ?? undefined : undefined,
    startsAt: rule.startsAt.trim() ? new Date(rule.startsAt).toISOString() : undefined,
    endsAt: rule.endsAt.trim() ? new Date(rule.endsAt).toISOString() : undefined,
    priority: toOptionalInteger(rule.priority, 0) ?? 0,
  };
}

export function priceRuleFromApi(rule: {
  currency: string;
  countryCode?: string | null;
  minQuantity: number;
  price: number;
  compareAtPrice?: number | null;
  startsAt?: string | null;
  endsAt?: string | null;
  priority: number;
}): VariantPriceRuleFormValue {
  return {
    currency: rule.currency,
    countryCode: rule.countryCode ?? "",
    minQuantity: String(rule.minQuantity),
    price: centsToAmount(rule.price),
    compareAtPrice: rule.compareAtPrice == null ? "" : centsToAmount(rule.compareAtPrice),
    startsAt: rule.startsAt ? rule.startsAt.slice(0, 16) : "",
    endsAt: rule.endsAt ? rule.endsAt.slice(0, 16) : "",
    priority: String(rule.priority),
  };
}
