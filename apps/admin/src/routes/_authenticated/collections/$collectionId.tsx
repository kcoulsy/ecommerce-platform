import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCollectionsQuery } from "@/hooks/use-catalog";

export const Route = createFileRoute("/_authenticated/collections/$collectionId")({
  component: CollectionDetailPage,
});

function CollectionDetailPage() {
  const { collectionId } = Route.useParams();
  const { data, isLoading, isError, refetch } = useCollectionsQuery();
  const collection = data?.data.find((c) => c.id === collectionId);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <AdminPageHeader title="Collection" />
        <Card className="rounded-none ring-1 ring-foreground/10">
          <CardHeader>
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-4">
        <AdminPageHeader title="Collection" />
        <div className="flex flex-col items-center justify-center gap-2 py-12">
          <p className="text-xs text-destructive">Failed to load collection.</p>
          <Button variant="outline" size="sm" className="text-xs" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="space-y-4">
        <AdminPageHeader title="Collection" />
        <p className="text-muted-foreground">Collection not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title={collection.name}
        description="Collection details."
        action={{ label: "Edit", to: `/collections/${collection.id}/edit` }}
      />

      <Card className="rounded-none ring-1 ring-foreground/10">
        <CardHeader>
          <CardTitle>Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Slug</span>
            <span>{collection.slug}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Description</span>
            <span>{collection.description || "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Sort Order</span>
            <span>{collection.sortOrder}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Status</span>
            <Badge variant={collection.active ? "default" : "secondary"}>
              {collection.active ? "Active" : "Inactive"}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
