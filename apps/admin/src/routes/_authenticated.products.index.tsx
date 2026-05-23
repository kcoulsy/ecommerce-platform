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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/products/")({
  component: ProductsIndexPage,
});

type ProductSummary = {
  id: string;
  name: string;
  slug: string;
  status: "draft" | "active" | "archived";
  media?: Array<{
    url: string;
    alt: string | null;
  }>;
};

function ProductsIndexPage() {
  const [status, setStatus] = useState<string>("all");
  const query = useProductsQuery({ status: status === "all" ? undefined : status });
  const products = query.data?.pages.flatMap((page) => page.data as ProductSummary[]) ?? [];

  const skeletonRows = Array.from({ length: 5 }).map((_, i) => (
    <TableRow key={`skeleton-${i}`}>
      <TableCell><Skeleton className="h-12 w-12" /></TableCell>
      <TableCell>
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </TableCell>
      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
      <TableCell className="text-right"><Skeleton className="h-4 w-12 ml-auto" /></TableCell>
    </TableRow>
  ));

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Products"
        description="Manage your products"
        action={{ label: "New Product", to: "/products/new" }}
      />
      <Select value={status} onValueChange={(v) => setStatus(v ?? "all")}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Filter by status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All</SelectItem>
          <SelectItem value="draft">Draft</SelectItem>
          <SelectItem value="active">Active</SelectItem>
          <SelectItem value="archived">Archived</SelectItem>
        </SelectContent>
      </Select>
      <div className="overflow-hidden rounded-none border ring-1 ring-foreground/10">
        <Table className="table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">Image</TableHead>
              <TableHead>Product</TableHead>
              <TableHead className="w-24">Status</TableHead>
              <TableHead className="w-20 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.isLoading ? (
              skeletonRows
            ) : (
              <>
                {products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      {product.media?.[0]?.url ? (
                        <img
                          src={product.media[0].url}
                          alt={product.media[0].alt || product.name}
                          className="h-12 w-12 rounded-sm border bg-muted object-cover"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-sm border bg-muted" />
                      )}
                    </TableCell>
                    <TableCell className="min-w-0">
                      <Link
                        to="/products/$productId"
                        params={{ productId: product.id }}
                        className="block truncate font-medium underline-offset-4 hover:underline"
                      >
                        {product.name}
                      </Link>
                      <p className="truncate text-muted-foreground">{product.slug}</p>
                    </TableCell>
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
              </>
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
