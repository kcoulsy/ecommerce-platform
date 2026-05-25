import { createFileRoute } from "@tanstack/react-router";

import { ProductDetailPage } from "@/modules/product/components/product-detail-page";

export const Route = createFileRoute("/product/$slug")({
  component: RouteComponent,
});

function RouteComponent() {
  const { slug } = Route.useParams();

  return <ProductDetailPage slug={slug} />;
}
