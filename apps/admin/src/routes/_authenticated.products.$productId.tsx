import { createFileRoute, Link } from "@tanstack/react-router";
import {
  useProductQuery,
  useProductVariantsQuery,
} from "@/hooks/use-products";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/products/$productId")({
  component: ProductDetailPage,
});

function ProductDetailPage() {
  const { productId } = Route.useParams();
  const productQuery = useProductQuery(productId);
  const variantsQuery = useProductVariantsQuery(productId);
  const product = productQuery.data?.data;

  if (productQuery.isLoading) {
    return <div className="text-xs">Loading...</div>;
  }

  if (!product) {
    return <div className="text-xs">Product not found</div>;
  }

  const variants = variantsQuery.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">{product.name}</h1>
          <p className="text-xs text-muted-foreground">{product.slug}</p>
        </div>
        <Button size="sm" asChild>
          <Link to="/products/$productId/edit" params={{ productId }}>
            Edit
          </Link>
        </Button>
      </div>

      <Tabs defaultValue="details">
        <TabsList variant="line">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="variants">Variants</TabsTrigger>
        </TabsList>
        <TabsContent value="details">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div>
                  <span className="text-muted-foreground">Status:</span>{" "}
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
                </div>
                <div>
                  <span className="text-muted-foreground">Name:</span>{" "}
                  {product.name}
                </div>
                <div>
                  <span className="text-muted-foreground">Slug:</span>{" "}
                  {product.slug}
                </div>
                {product.description && (
                  <div>
                    <span className="text-muted-foreground">
                      Description:
                    </span>{" "}
                    {product.description}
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
                  {product.seoTitle || "—"}
                </div>
                <div>
                  <span className="text-muted-foreground">
                    SEO Description:
                  </span>{" "}
                  {product.seoDescription || "—"}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        <TabsContent value="variants">
          <div className="rounded-none border ring-1 ring-foreground/10">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Currency</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {variants.map((variant) => (
                  <TableRow key={variant.id}>
                    <TableCell className="font-medium">
                      {variant.sku}
                    </TableCell>
                    <TableCell>{variant.price}</TableCell>
                    <TableCell>{variant.currency}</TableCell>
                    <TableCell>
                      <Badge
                        variant={variant.active ? "default" : "secondary"}
                      >
                        {variant.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {variants.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-center text-muted-foreground"
                    >
                      No variants found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
