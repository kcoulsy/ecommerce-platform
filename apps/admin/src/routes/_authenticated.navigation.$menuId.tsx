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
  const { data, isLoading, isError, refetch } = useNavigationMenuQuery(menuId);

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

      {isLoading && (
        <Card>
          <CardHeader>
            <div className="space-y-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-1/2" />
          </CardContent>
        </Card>
      )}

      {isError && (
        <div className="flex flex-col items-center justify-center gap-2 py-12">
          <p className="text-xs text-destructive">Failed to load navigation menu.</p>
          <Button variant="outline" size="sm" className="text-xs" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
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

      {menu && (
        <Card>
          <CardHeader>
            <CardTitle>Structure</CardTitle>
            <CardDescription>
              {menu.location === "header" ? "Top links and hover groups." : "Footer groups."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {menu.location === "header" ? (
              menu.links.length === 0 ? (
                <p className="text-xs text-muted-foreground">No top links configured.</p>
              ) : (
                <div className="space-y-3">
                  {menu.links.map((link: any) => (
                    <div key={link.id} className="space-y-2 border p-3">
                      <LinkSummary link={link} />
                      {link.groups.length > 0 && (
                        <div className="grid gap-2 pl-3 md:grid-cols-2">
                          {link.groups.map((group: any) => (
                            <GroupSummary key={group.id} group={group} />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )
            ) : menu.groups.length === 0 ? (
              <p className="text-xs text-muted-foreground">No groups configured.</p>
            ) : (
              <div className="grid gap-2 md:grid-cols-2">
                {menu.groups.map((group: any) => (
                  <GroupSummary key={group.id} group={group} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Button variant="outline" asChild>
        <Link to="/navigation">Back to Navigation</Link>
      </Button>
    </div>
  );
}

function GroupSummary({ group }: { group: any }) {
  return (
    <div className="space-y-2 border bg-background p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium">{group.title}</p>
        <Badge variant={group.active ? "default" : "secondary"}>
          {group.active ? "Active" : "Inactive"}
        </Badge>
      </div>
      {group.links.length === 0 ? (
        <p className="text-xs text-muted-foreground">No links.</p>
      ) : (
        <div className="space-y-1">
          {group.links.map((link: any) => (
            <LinkSummary key={link.id} link={link} />
          ))}
        </div>
      )}
    </div>
  );
}

function LinkSummary({ link }: { link: any }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="font-medium">{link.label}</span>
      <span className="text-muted-foreground">
        {link.targetType === "url" ? link.url : `${link.targetType}:${link.targetId}`}
      </span>
      {!link.active && <Badge variant="secondary">Inactive</Badge>}
    </div>
  );
}
