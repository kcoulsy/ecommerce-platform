import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin-page-header";
import { ProductForm, type ProductFormPayload } from "@/components/product-form";
import { useCreateProductMutation } from "@/hooks/use-products";

export const Route = createFileRoute("/_authenticated/products/new")({
  component: NewProductPage,
});

function NewProductPage() {
  const navigate = useNavigate();
  const createProduct = useCreateProductMutation();

  async function handleSubmit(payload: ProductFormPayload) {
    try {
      const result = await createProduct.mutateAsync(payload);
      toast.success("Product created");
      navigate({
        to: "/products/$productId",
        params: { productId: result.data.id },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create product");
    }
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader title="New Product" description="Create a new product." />
      <ProductForm
        submitLabel="Create Product"
        submittingLabel="Creating..."
        isSubmitting={createProduct.isPending}
        onCancel={() => navigate({ to: "/products" })}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
