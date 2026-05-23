import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/admin-page-header";
import { PaginationControls } from "@/components/pagination-controls";
import { useProductsQuery } from "@/hooks/use-products";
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

export const Route = createFileRoute("/_authenticated/products/")({
  component: ProductsIndexPage,
});

function ProductsIndexPage() {
  const query = useProductsQuery();
  const products = query.data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Products"
        description="Manage your products"
        action={{ label: "New Product", to: "/products/new" }}
      />
      <div className="rounded-none border ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((product) => (
              <TableRow key={product.id}>
                <TableCell className="font-medium">{product.name}</TableCell>
                <TableCell>{product.slug}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      product.status === "active"
                        ? "default"
                        : product.status === "archived"
                          ? "destructive"
                          : "secondary"
                    }
                  >
                    {product.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="link" size="sm" asChild>
                    <Link
                      to="/products/$productId"
                      params={{ productId: product.id }}
                    >
                      View
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {products.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="text-center text-muted-foreground"
                >
                  No products found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <PaginationControls
        hasNextPage={query.hasNextPage}
        hasPreviousPage={false}
        onNext={() => query.fetchNextPage()}
        onPrevious={() => {}}
        isLoading={query.isFetchingNextPage}
      />
    </div>
  );
}
