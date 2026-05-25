import { useCart } from "@ecommerce-platform/design-system/components/cart-provider";
import { ProductInformation } from "@ecommerce-platform/design-system/components/product-information";
import { Recommendations } from "@ecommerce-platform/design-system/components/recommendations";
import { toast } from "sonner";

import { EmptyState, ErrorState, HomeLinkButton, PageLoadingState } from "@/modules/shared/components/async-state";

import { useProduct, useProducts } from "../hooks";
import {
  findSelectedVariant,
  isVariantInStock,
  mapProductCardProduct,
  mapProductInformationProduct,
} from "../mappers";

export function ProductDetailPage({ slug }: { slug: string }) {
  const productQuery = useProduct(slug);
  const product = productQuery.data?.data;
  const categorySlug = product?.categories[0]?.slug;
  const relatedProductsQuery = useProducts({
    category: categorySlug,
    limit: 5,
    enabled: Boolean(categorySlug),
  });
  const { addItem, isMutating, setIsOpen } = useCart();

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
      <ProductInformation
        product={detailProduct}
        addToCartDisabled={isMutating}
        addToCartLabel={isMutating ? "Adding..." : "Add to cart"}
        isAddToCartDisabled={(color, size) =>
          !isVariantInStock(findSelectedVariant(product, { color, size }))
        }
        onAddToCart={async (_product, quantity, color, size) => {
          const selectedVariant = findSelectedVariant(product, { color, size });
          if (!selectedVariant || !isVariantInStock(selectedVariant)) return;

          try {
            await addItem({ variantId: selectedVariant.id, quantity });
            setIsOpen(true);
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not add item to cart");
          }
        }}
      />
      <Recommendations title="Related products" products={relatedProducts} layout="grid" />
    </>
  );
}
