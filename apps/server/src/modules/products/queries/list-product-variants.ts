import { getProductByIdOrSlug } from "./get-product-by-id-or-slug";

export async function listProductVariants(
  productId: string,
  options: { storefrontOnly?: boolean } = {},
) {
  const product = await getProductByIdOrSlug(productId, {
    storefrontOnly: options.storefrontOnly,
  });

  return options.storefrontOnly
    ? product.variants.filter((variant) => variant.active)
    : product.variants;
}
