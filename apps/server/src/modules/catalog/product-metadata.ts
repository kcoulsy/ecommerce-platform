export type ProductKind = "physical" | "digital" | "service" | "bundle";

export type ProductMetadata = {
  kind: ProductKind;
  requiresShipping: boolean;
  trackInventory: boolean;
};

export function defaultFlagsForKind(kind: ProductKind): Pick<ProductMetadata, "requiresShipping" | "trackInventory"> {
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

export function normalizeProductMetadata(input: {
  kind?: ProductKind;
  requiresShipping?: boolean;
  trackInventory?: boolean;
}): ProductMetadata {
  const kind = input.kind ?? "physical";
  const defaults = defaultFlagsForKind(kind);

  return {
    kind,
    requiresShipping: input.requiresShipping ?? defaults.requiresShipping,
    trackInventory: input.trackInventory ?? defaults.trackInventory,
  };
}

export function cartRequiresShipping(items: Pick<ProductMetadata, "requiresShipping">[]): boolean {
  return items.some((item) => item.requiresShipping);
}

/** Physical/shipped goods are taxed on subtotal+shipping; digital-only carts tax line subtotal only. */
export function cartHasShippableItems(items: Pick<ProductMetadata, "requiresShipping" | "kind">[]): boolean {
  return items.some((item) => item.requiresShipping && item.kind !== "digital" && item.kind !== "service");
}

export function cartHasDigitalOnlyItems(items: Pick<ProductMetadata, "kind">[]): boolean {
  return items.length > 0 && items.every((item) => item.kind === "digital" || item.kind === "service");
}
