import { createFileRoute, Link } from "@tanstack/react-router";
import { useNavigationMenuQuery } from "@/hooks/use-navigation";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/navigation/$menuId")({
  component: NavigationDetailPage,
});

function NavigationDetailPage() {
  const { menuId } = Route.useParams();
  const { data, status } = useNavigationMenuQuery(menuId);

  const menu = data?.data;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <AdminPageHeader title="Navigation Menu Details" />
        <Button size="sm" asChild>
          <Link to="/navigation/$menuId/edit" params={{ menuId }}>
            Edit
          </Link>
        </Button>
      </div>

      {status === "pending" && (
        <div className="space-y-4">
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {status === "error" && (
        <p className="text-destructive">Failed to load navigation menu.</p>
      )}

      {menu && (
        <Card>
          <CardHeader>
            <CardTitle>{menu.title}</CardTitle>
            <CardDescription>{menu.handle}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-xs">Active</span>
              <Badge variant={menu.active ? "default" : "secondary"}>
                {menu.active ? "Yes" : "No"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      <Button variant="outline" asChild>
        <Link to="/navigation">Back to Navigation</Link>
      </Button>
    </div>
  );
}
