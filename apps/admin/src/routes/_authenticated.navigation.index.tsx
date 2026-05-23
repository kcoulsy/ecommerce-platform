import { createFileRoute, Link } from "@tanstack/react-router";
import { useNavigationMenusQuery } from "@/hooks/use-navigation";
import { AdminPageHeader } from "@/components/admin-page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/navigation/")({
  component: NavigationPage,
});

function NavigationPage() {
  const { data, status } = useNavigationMenusQuery();
  const menus = data?.data ?? [];

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Navigation"
        description="Manage navigation menus."
        action={{ label: "New Menu", to: "/navigation/new" }}
      />

      <div className="rounded-none border bg-card ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Handle</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Active</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {status === "pending" && (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                </TableRow>
              ))
            )}
            {status === "error" && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-destructive">
                  Failed to load navigation menus.
                </TableCell>
              </TableRow>
            )}
            {menus.length === 0 && status === "success" && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  No menus found.
                </TableCell>
              </TableRow>
            )}
            {menus.map((menu) => (
              <TableRow key={menu.id}>
                <TableCell className="font-medium">{menu.handle}</TableCell>
                <TableCell>{menu.title}</TableCell>
                <TableCell>
                  <Badge variant={menu.active ? "default" : "secondary"}>
                    {menu.active ? "Yes" : "No"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button size="sm" variant="outline" asChild>
                      <Link to="/navigation/$menuId" params={{ menuId: menu.id }}>
                        View
                      </Link>
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <Link to="/navigation/$menuId/edit" params={{ menuId: menu.id }}>
                        Edit
                      </Link>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
