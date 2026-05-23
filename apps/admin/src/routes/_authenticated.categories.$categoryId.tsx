import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute(
  "/_authenticated/categories/$categoryId"
)({
  component: CategoryDetailPage,
});

function CategoryDetailPage() {
  const { categoryId } = Route.useParams();
  const categoryQuery = useQuery({
    queryKey: ["admin", "categories", categoryId],
    queryFn: async () => {
      const res = await apiClient.v1.admin.categories[":categoryId"].$get({
        param: { categoryId },
      });
      return res.json();
    },
    enabled: !!categoryId,
  });

  const category = categoryQuery.data?.data;

  if (categoryQuery.isLoading) {
    return <div className="text-xs">Loading...</div>;
  }

  if (!category) {
    return <div className="text-xs">Category not found</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">{category.name}</h1>
          <p className="text-xs text-muted-foreground">{category.slug}</p>
        </div>
        <Button size="sm" asChild>
          <Link
            to="/categories/$categoryId/edit"
            params={{ categoryId }}
          >
            Edit
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <span className="text-muted-foreground">Active:</span>{" "}
              <Badge variant={category.active ? "default" : "secondary"}>
                {category.active ? "Yes" : "No"}
              </Badge>
            </div>
            <div>
              <span className="text-muted-foreground">Sort Order:</span>{" "}
              {category.sortOrder}
            </div>
            {category.parentId && (
              <div>
                <span className="text-muted-foreground">Parent ID:</span>{" "}
                {category.parentId}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>SEO</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <span className="text-muted-foreground">SEO Title:</span>{" "}
              {category.seoTitle || "—"}
            </div>
            <div>
              <span className="text-muted-foreground">SEO Description:</span>{" "}
              {category.seoDescription || "—"}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
