import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { env } from "@ecommerce-platform/env/web";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute(
  "/_authenticated/categories/$categoryId"
)({
  component: CategoryDetailPage,
});

function CategoryDetailPage() {
  const { categoryId } = Route.useParams();
  const baseURL = env.VITE_SERVER_URL;

  const categoryQuery = useQuery({
    queryKey: ["admin", "categories", categoryId],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/categories/${categoryId}`, {
        credentials: "include",
      });
      return res.json();
    },
    enabled: !!categoryId,
  });

  const category = categoryQuery.data?.data;

  if (categoryQuery.isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
          <Skeleton className="h-9 w-16" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-20" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-12" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (categoryQuery.isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-12">
        <p className="text-xs text-destructive">Failed to load category.</p>
        <Button variant="outline" size="sm" className="text-xs" onClick={() => categoryQuery.refetch()}>
          Retry
        </Button>
      </div>
    );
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
