import { ProductGrid } from "@ecommerce-platform/design-system/components/product-grid";
import { Button } from "@ecommerce-platform/design-system/primitives/button";
import { useSearch } from "@tanstack/react-router";

import { useProducts } from "@/modules/product/hooks";
import { mapProductCardProduct } from "@/modules/product/mappers";
import { EmptyState, ErrorState, HomeLinkButton, PageLoadingState } from "@/modules/shared/components/async-state";

import { useCategory } from "../hooks";

export function CategoryPage({ slug }: { slug: string }) {
  const search = useSearch({ strict: false }) as { q?: string };
  const categoryQuery = useCategory(slug);
  const productsQuery = useProducts({
    category: slug === "all" || slug === "new" ? undefined : slug,
    q: search.q,
    limit: 24,
  });

  if ((slug !== "all" && slug !== "new" && categoryQuery.isPending) || productsQuery.isPending) {
    return <PageLoadingState />;
  }

  if ((slug !== "all" && slug !== "new" && categoryQuery.isError) || productsQuery.isError) {
    return (
      <ErrorState
        title="Category unavailable"
        message="We could not load this category right now."
        action={<HomeLinkButton />}
      />
    );
  }

  const category = categoryQuery.data?.data;
  const title = slug === "all" ? "All Products" : slug === "new" ? "New Arrivals" : category?.name ?? "Products";
  const description =
    slug === "all"
      ? "Browse the full catalogue."
      : slug === "new"
        ? "Freshly added products, sorted by newest first."
      : category?.seoDescription ?? "Browse products in this category.";
  const products = productsQuery.data?.pages.flatMap((page) => page.data).map(mapProductCardProduct) ?? [];

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 lg:px-8">
      <header className="mb-10 flex flex-col gap-3">
        <p className="text-sm uppercase tracking-wide text-muted-foreground">Category</p>
        <h1 className="text-3xl font-medium lg:text-4xl">{title}</h1>
        <p className="max-w-2xl text-muted-foreground">{description}</p>
      </header>

      {products.length > 0 ? (
        <>
          <ProductGrid products={products} />
          {productsQuery.hasNextPage ? (
            <div className="mt-10 flex justify-center">
              <Button
                variant="outline"
                onClick={() => void productsQuery.fetchNextPage()}
                disabled={productsQuery.isFetchingNextPage}
              >
                {productsQuery.isFetchingNextPage ? "Loading..." : "Load more"}
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState
          title="No products found"
          message="There are no products matching this category yet."
          action={<HomeLinkButton />}
        />
      )}
    </main>
  );
}
