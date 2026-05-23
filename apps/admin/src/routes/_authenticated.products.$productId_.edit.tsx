import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin-page-header";
import { ProductForm, type ProductFormPayload } from "@/components/product-form";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useProductQuery, useUpdateProductMutation } from "@/hooks/use-products";

export const Route = createFileRoute("/_authenticated/products/$productId_/edit")({
  component: EditProductPage,
});

function EditProductPage() {
  const { productId } = Route.useParams();
  const navigate = useNavigate();
  const productQuery = useProductQuery(productId);
  const updateProduct = useUpdateProductMutation();
  const product = productQuery.data?.data;

  async function handleSubmit(payload: ProductFormPayload) {
    try {
      await updateProduct.mutateAsync({ id: productId, data: payload });
      toast.success("Product updated");
      navigate({
        to: "/products/$productId",
        params: { productId },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update product");
    }
  }

  if (productQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (productQuery.isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-12">
        <p className="text-xs text-destructive">Failed to load product.</p>
        <Button variant="outline" size="sm" onClick={() => productQuery.refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  if (!product) {
    return <div className="text-xs">Product not found</div>;
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Edit Product" description="Update product details." />
      <ProductForm
        initialProduct={product}
        submitLabel="Save Product"
        submittingLabel="Saving..."
        isSubmitting={updateProduct.isPending}
        onCancel={() =>
          navigate({
            to: "/products/$productId",
            params: { productId },
          })
        }
        onSubmit={handleSubmit}
      />
    </div>
  );
}
