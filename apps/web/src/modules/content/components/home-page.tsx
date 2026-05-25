import { ContentBlocksRenderer } from "@ecommerce-platform/design-system/components/content-blocks-renderer";
import { ProductGrid } from "@ecommerce-platform/design-system/components/product-grid";
import { Button } from "@ecommerce-platform/design-system/primitives/button";
import { Link } from "@tanstack/react-router";

import { useProducts } from "@/modules/product/hooks";
import { mapProductCardProduct } from "@/modules/product/mappers";
import { isNotFoundError } from "@/modules/shared/api";
import { ErrorState, PageLoadingState } from "@/modules/shared/components/async-state";

import { useHomeContent } from "../hooks";

export function HomePage() {
  const homeContent = useHomeContent();
  const productsQuery = useProducts({ limit: 8 });

  if (homeContent.isPending && productsQuery.isPending) {
    return <PageLoadingState />;
  }

  if (homeContent.isError && !isNotFoundError(homeContent.error)) {
    return (
      <ErrorState
        title="Home page unavailable"
        message="We could not load the storefront content right now."
      />
    );
  }

  const products = productsQuery.data?.pages.flatMap((page) => page.data).map(mapProductCardProduct) ?? [];
  const blocks = homeContent.data?.data.blocks ?? [];

  return (
    <main>
      {blocks.length > 0 ? (
        <ContentBlocksRenderer blocks={blocks} className="px-0 py-8" />
      ) : (
        <FallbackHero />
      )}

      <section className="mx-auto max-w-7xl px-4 py-12 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-wide text-muted-foreground">Featured</p>
            <h2 className="mt-2 text-2xl font-medium">Latest products</h2>
          </div>
          <Button variant="outline" asChild>
            <Link to="/category/$slug" params={{ slug: "all" }} search={{ q: undefined }}>
              Shop all
            </Link>
          </Button>
        </div>
        <ProductGrid products={products} emptyMessage="No featured products are available yet." />
      </section>
    </main>
  );
}

function FallbackHero() {
  return (
    <section className="border-b bg-secondary/40">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-16 lg:px-8">
        <p className="text-sm uppercase tracking-wide text-muted-foreground">Storefront</p>
        <div className="max-w-3xl">
          <h1 className="text-4xl font-medium tracking-tight lg:text-6xl">
            Curated essentials for everyday commerce.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
            Explore active products and categories from the catalogue while the homepage content is being curated.
          </p>
        </div>
        <div>
          <Button asChild>
            <Link to="/category/$slug" params={{ slug: "all" }} search={{ q: undefined }}>
              Shop products
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
