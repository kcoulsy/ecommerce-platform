import { createFileRoute } from "@tanstack/react-router";

import { CategoryPage } from "@/modules/category/components/category-page";

export const Route = createFileRoute("/category/$slug")({
  component: RouteComponent,
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search.q === "string" ? search.q : undefined,
  }),
});

function RouteComponent() {
  const { slug } = Route.useParams();

  return <CategoryPage slug={slug} />;
}
