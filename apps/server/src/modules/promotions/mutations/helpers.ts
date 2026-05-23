export function createPromotionId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`;
}

export function normalizeCouponCode(code: string) {
  return code.trim().toUpperCase();
}
