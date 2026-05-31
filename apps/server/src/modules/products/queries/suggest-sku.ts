import { generateSku } from "@ecommerce-platform/shared/sku";
import { ensureVariantSkuAvailable } from "../mutations/helpers";

export async function suggestSku(slug: string, exceptVariantId?: string) {
  const trimmed = slug.trim();
  if (!trimmed) {
    return generateSku("product");
  }

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const candidate = generateSku(trimmed);
    try {
      await ensureVariantSkuAvailable(candidate, exceptVariantId);
      return candidate;
    } catch {
      // Try another suffix when SKU already exists.
    }
  }

  return generateSku(`${trimmed}-${Date.now()}`);
}
