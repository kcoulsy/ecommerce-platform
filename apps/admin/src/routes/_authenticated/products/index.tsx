import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminPageHeader } from "@/components/admin-page-header";
import { PaginationControls } from "@/components/pagination-controls";
import { useArchiveProductMutation, useProductsQuery } from "@/hooks/use-products";
import { useProductTypesQuery } from "@/hooks/use-catalog";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";
import { ArchiveIcon, SearchIcon } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/products/")({
  component: ProductsIndexPage,
});

type ProductSummary = {
  id: string;
  name: string;
  slug: string;
  status: "draft" | "active" | "archived";
  kind: "physical" | "digital" | "service" | "bundle";
  trackInventory: boolean;
  productType?: { id: string; name: string } | null;
  variants?: Array<{
    sku: string;
    price: number;
    currency: string;
    active: boolean;
    inventory?: { available: number; lowStockThreshold: number } | null;
  }>;
  media?: Array<{
    url: string;
    alt: string | null;
  }>;
};

function ProductsIndexPage() {
  const [status, setStatus] = useState<string>("all");
  const [kind, setKind] = useState<string>("all");
  const [productType, setProductType] = useState<string>("all");
  const [stock, setStock] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const productTypesQuery = useProductTypesQuery();
  const archiveProduct = useArchiveProductMutation();
  const query = useProductsQuery({
    status: status === "all" ? undefined : status,
    kind: kind === "all" ? undefined : kind,
    productType: productType === "all" ? undefined : productType,
    stock: stock === "all" ? undefined : stock,
    q: search.trim() || undefined,
  });
  const products = query.data?.pages.flatMap((page) => page.data as ProductSummary[]) ?? [];
  const productTypes = (productTypesQuery.data?.data ?? []) as any[];
  const allSelected = products.length > 0 && products.every((product) => selectedIds.includes(product.id));

  async function archiveSelected() {
    try {
      await Promise.all(selectedIds.map((id) => archiveProduct.mutateAsync(id)));
      toast.success("Selected products archived");
      setSelectedIds([]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to archive selected products");
    }
  }

  const skeletonRows = Array.from({ length: 5 }).map((_, i) => (
    <TableRow key={`skeleton-${i}`}>
      <TableCell><Skeleton className="h-4 w-4" /></TableCell>
      <TableCell><Skeleton className="h-12 w-12" /></TableCell>
      <TableCell>
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </TableCell>
      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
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
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[240px] flex-1">
          <SearchIcon className="pointer-events-none absolute left-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-8"
            value={search}
            placeholder="Search products"
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <Select value={status} onValueChange={(v) => setStatus(v ?? "all")}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
        <Select value={kind} onValueChange={(v) => setKind(v ?? "all")}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Kind" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Kinds</SelectItem>
            <SelectItem value="physical">Physical</SelectItem>
            <SelectItem value="digital">Digital</SelectItem>
            <SelectItem value="service">Service</SelectItem>
            <SelectItem value="bundle">Bundle</SelectItem>
          </SelectContent>
        </Select>
        <Select value={productType} onValueChange={(v) => setProductType(v ?? "all")}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Product type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {productTypes.map((type) => (
              <SelectItem key={type.id} value={String(type.id)}>
                {type.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={stock} onValueChange={(v) => setStock(v ?? "all")}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Stock" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Stock</SelectItem>
            <SelectItem value="in_stock">In Stock</SelectItem>
            <SelectItem value="low_stock">Low Stock</SelectItem>
            <SelectItem value="out_of_stock">Out Of Stock</SelectItem>
            <SelectItem value="untracked">Untracked</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          size="sm"
          disabled={selectedIds.length === 0 || archiveProduct.isPending}
          onClick={archiveSelected}
        >
          <ArchiveIcon />
          Archive
        </Button>
      </div>
      <div className="overflow-hidden rounded-none border ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={(checked) =>
                    setSelectedIds(checked === true ? products.map((product) => product.id) : [])
                  }
                />
              </TableHead>
              <TableHead className="w-16">Image</TableHead>
              <TableHead>Product</TableHead>
              <TableHead className="w-32">Type</TableHead>
              <TableHead className="w-32">Price</TableHead>
              <TableHead className="w-32">Stock</TableHead>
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
                      <Checkbox
                        checked={selectedIds.includes(product.id)}
                        onCheckedChange={(checked) =>
                          setSelectedIds((current) =>
                            checked === true
                              ? current.includes(product.id)
                                ? current
                                : [...current, product.id]
                              : current.filter((id) => id !== product.id),
                          )
                        }
                      />
                    </TableCell>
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
                      <p className="truncate text-xs text-muted-foreground">
                        {variantSummary(product)}
                      </p>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <Badge variant="outline">{product.kind}</Badge>
                        <p className="truncate text-xs text-muted-foreground">
                          {product.productType?.name ?? "No type"}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>{priceRange(product)}</TableCell>
                    <TableCell>
                      <StockBadge product={product} />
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
                      colSpan={8}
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

function variantSummary(product: ProductSummary) {
  const variants = product.variants ?? [];
  if (variants.length === 0) return "No variants";
  if (variants.length === 1) return variants[0]?.sku ?? "1 variant";
  return `${variants.length} variants`;
}

function priceRange(product: ProductSummary) {
  const variants = product.variants ?? [];
  if (variants.length === 0) return "-";
  const prices = variants.map((variant) => variant.price);
  const currency = variants[0]?.currency ?? "USD";
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? formatMoney(min, currency) : `${formatMoney(min, currency)} - ${formatMoney(max, currency)}`;
}

function StockBadge({ product }: { product: ProductSummary }) {
  if (!product.trackInventory) return <Badge variant="secondary">Untracked</Badge>;

  const available = (product.variants ?? []).reduce(
    (total, variant) => total + (variant.inventory?.available ?? 0),
    0,
  );
  const lowStock = (product.variants ?? []).some(
    (variant) =>
      variant.inventory &&
      variant.inventory.available > 0 &&
      variant.inventory.available <= variant.inventory.lowStockThreshold,
  );

  if (available <= 0) return <Badge variant="destructive">Out</Badge>;
  if (lowStock) return <Badge variant="secondary">Low</Badge>;
  return <Badge variant="default">In stock</Badge>;
}

function formatMoney(value: number, currency = "USD") {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  }).format(value / 100);
}
