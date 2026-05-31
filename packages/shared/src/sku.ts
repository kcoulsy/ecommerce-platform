const SKU_SUFFIX_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function defaultSku(slug: string) {
  return slug
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
}

export function randomSkuSuffix(length = 4) {
  let suffix = "";
  for (let index = 0; index < length; index += 1) {
    suffix += SKU_SUFFIX_CHARS[Math.floor(Math.random() * SKU_SUFFIX_CHARS.length)];
  }
  return suffix;
}

export function generateSku(slug: string) {
  const base = defaultSku(slug);
  if (!base) return randomSkuSuffix(8);
  const suffix = randomSkuSuffix();
  const combined = `${base}-${suffix}`;
  return combined.slice(0, 120);
}
