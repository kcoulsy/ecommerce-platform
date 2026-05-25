import { createFileRoute, Link } from "@tanstack/react-router";
import { useBannerQuery } from "@/hooks/use-banners";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/banners/$bannerId")({
  component: BannerDetailPage,
});

function BannerDetailPage() {
  const { bannerId } = Route.useParams();
  const { data, isLoading, isError, refetch } = useBannerQuery(bannerId);

  const banner = data?.data;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <AdminPageHeader title="Banner Details" />
        <Button size="sm" asChild>
          <Link to="/banners/$bannerId/edit" params={{ bannerId }}>
            Edit
          </Link>
        </Button>
      </div>

      {isLoading && (
        <Card>
          <CardHeader>
            <div className="space-y-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-full" />
          </CardContent>
        </Card>
      )}

      {isError && (
        <div className="flex flex-col items-center justify-center gap-2 py-12">
          <p className="text-xs text-destructive">Failed to load banner.</p>
          <Button variant="outline" size="sm" className="text-xs" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      {banner && (
        <Card>
          <CardHeader>
            <CardTitle>{banner.title}</CardTitle>
            <CardDescription>{banner.blockKey}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <span className="text-muted-foreground text-xs">Message</span>
              <p className="text-sm">{banner.message}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-xs">Active</span>
              <Badge variant={banner.active ? "default" : "secondary"}>
                {banner.active ? "Yes" : "No"}
              </Badge>
            </div>
            <div>
              <span className="text-muted-foreground text-xs">Starts At</span>
              <p className="text-sm">
                {banner.startsAt ? new Date(banner.startsAt).toLocaleString() : "—"}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground text-xs">Ends At</span>
              <p className="text-sm">
                {banner.endsAt ? new Date(banner.endsAt).toLocaleString() : "—"}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Button variant="outline" asChild>
        <Link to="/banners">Back to Banners</Link>
      </Button>
    </div>
  );
}
