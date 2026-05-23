import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";
import { useEffect } from "react";
import {
  useProductQuery,
  useUpdateProductMutation,
} from "@/hooks/use-products";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import z from "zod";

export const Route = createFileRoute(
  "/_authenticated/products/$productId/edit"
)({
  component: EditProductPage,
});

function EditProductPage() {
  const { productId } = Route.useParams();
  const navigate = useNavigate();
  const productQuery = useProductQuery(productId);
  const updateProduct = useUpdateProductMutation();

  const form = useForm({
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      status: "draft" as "draft" | "active" | "archived",
      seoTitle: "",
      seoDescription: "",
    },
    onSubmit: async ({ value }) => {
      try {
        await updateProduct.mutateAsync({ id: productId, data: value });
        toast.success("Product updated");
        navigate({
          to: "/products/$productId",
          params: { productId },
        });
      } catch {
        toast.error("Failed to update product");
      }
    },
    validators: {
      onSubmit: z.object({
        name: z.string().min(1, "Name is required").max(160),
        slug: z.string().min(1, "Slug is required").max(180),
        description: z.string().max(10000).optional(),
        status: z.enum(["draft", "active", "archived"]),
        seoTitle: z.string().max(180).optional(),
        seoDescription: z.string().max(320).optional(),
      }),
    },
  });

  useEffect(() => {
    if (productQuery.data?.data) {
      const p = productQuery.data.data;
      form.setFieldValue("name", p.name);
      form.setFieldValue("slug", p.slug);
      form.setFieldValue("description", p.description ?? "");
      form.setFieldValue("status", p.status);
      form.setFieldValue("seoTitle", p.seoTitle ?? "");
      form.setFieldValue("seoDescription", p.seoDescription ?? "");
    }
  }, [productQuery.data, form]);

  if (productQuery.isLoading) {
    return <div className="text-xs">Loading...</div>;
  }

  if (!productQuery.data?.data) {
    return <div className="text-xs">Product not found</div>;
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Edit Product"
        description="Update product details"
      />
      <Card>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              form.handleSubmit();
            }}
            className="space-y-4"
          >
            <form.Field name="name">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>Name</Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                  {field.state.meta.errors.map((error) => (
                    <p key={error?.message} className="text-xs text-red-500">
                      {error?.message}
                    </p>
                  ))}
                </div>
              )}
            </form.Field>

            <form.Field name="slug">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>Slug</Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                  {field.state.meta.errors.map((error) => (
                    <p key={error?.message} className="text-xs text-red-500">
                      {error?.message}
                    </p>
                  ))}
                </div>
              )}
            </form.Field>

            <form.Field name="description">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>Description</Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </div>
              )}
            </form.Field>

            <form.Field name="status">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>Status</Label>
                  <Select
                    value={field.state.value}
                    onValueChange={(value) =>
                      field.handleChange(value as "draft" | "active" | "archived")
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.Field>

            <form.Field name="seoTitle">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>SEO Title</Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </div>
              )}
            </form.Field>

            <form.Field name="seoDescription">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>SEO Description</Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </div>
              )}
            </form.Field>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  navigate({
                    to: "/products/$productId",
                    params: { productId },
                  })
                }
              >
                Cancel
              </Button>
              <form.Subscribe
                selector={(state) => ({
                  canSubmit: state.canSubmit,
                  isSubmitting: state.isSubmitting,
                })}
              >
                {({ canSubmit, isSubmitting }) => (
                  <Button type="submit" disabled={!canSubmit || isSubmitting}>
                    {isSubmitting ? "Saving..." : "Save Product"}
                  </Button>
                )}
              </form.Subscribe>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
