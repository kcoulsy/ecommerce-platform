import { useCart } from "@ecommerce-platform/design-system/components/cart-provider";
import { ProductInformation } from "@ecommerce-platform/design-system/components/product-information";
import { Recommendations } from "@ecommerce-platform/design-system/components/recommendations";

import { EmptyState, ErrorState, HomeLinkButton, PageLoadingState } from "@/modules/shared/components/async-state";

import { useProduct, useProducts } from "../hooks";
import { mapProductCardProduct, mapProductInformationProduct } from "../mappers";

export function ProductDetailPage({ slug }: { slug: string }) {
  const productQuery = useProduct(slug);
  const product = productQuery.data?.data;
  const categorySlug = product?.categories[0]?.slug;
  const relatedProductsQuery = useProducts({
    category: categorySlug,
    limit: 5,
    enabled: Boolean(categorySlug),
  });
  const { addItem } = useCart();

  if (productQuery.isPending) return <PageLoadingState />;

  if (productQuery.isError) {
    return (
      <ErrorState
        title="Product unavailable"
        message="We could not load this product."
        action={<HomeLinkButton />}
      />
    );
  }

  if (!product) {
    return (
      <EmptyState
        title="Product not found"
        message="This product may have moved or is no longer available."
        action={<HomeLinkButton />}
      />
    );
  }

  const detailProduct = mapProductInformationProduct(product);
  const relatedProducts =
    relatedProductsQuery.data?.pages
      .flatMap((page) => page.data)
      .filter((item) => item.id !== product.id)
      .slice(0, 4)
      .map(mapProductCardProduct) ?? [];

  return (
    <>
      <ProductInformation product={detailProduct} onAddToCart={addItem} />
      <Recommendations title="Related products" products={relatedProducts} layout="grid" />
    </>
  );
}
