import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/admin-page-header";
import { useCategoriesQuery } from "@/hooks/use-catalog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/categories/")({
  component: CategoriesIndexPage,
});

function CategoriesIndexPage() {
  const query = useCategoriesQuery();
  const categories = query.data?.data ?? [];

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Categories"
        description="Manage your categories"
        action={{ label: "New Category", to: "/categories/new" }}
      />
      <div className="rounded-none border ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Active</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((category) => (
              <TableRow key={category.id}>
                <TableCell className="font-medium">{category.name}</TableCell>
                <TableCell>{category.slug}</TableCell>
                <TableCell>
                  <Badge variant={category.active ? "default" : "secondary"}>
                    {category.active ? "Yes" : "No"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button variant="link" size="sm" asChild>
                      <Link
                        to="/categories/$categoryId"
                        params={{ categoryId: category.id }}
                      >
                        View
                      </Link>
                    </Button>
                    <Button variant="link" size="sm" asChild>
                      <Link
                        to="/categories/$categoryId/edit"
                        params={{ categoryId: category.id }}
                      >
                        Edit
                      </Link>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {categories.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="text-center text-muted-foreground"
                >
                  No categories found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
