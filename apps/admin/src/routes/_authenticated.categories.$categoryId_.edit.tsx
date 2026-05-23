import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  useCategoriesQuery,
  useUpdateCategoryMutation,
} from "@/hooks/use-catalog";
import { env } from "@ecommerce-platform/env/web";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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
  "/_authenticated/categories/$categoryId_/edit"
)({
  component: EditCategoryPage,
});

const categorySchema = z.object({
  name: z.string().min(1, "Name is required").max(160),
  slug: z.string().min(1, "Slug is required").max(180),
  parentId: z.string().min(1).nullable().optional(),
  sortOrder: z.number().int().min(0),
  seoTitle: z.string().max(180).optional(),
  seoDescription: z.string().max(320).optional(),
  active: z.boolean(),
});

function EditCategoryPage() {
  const { categoryId } = Route.useParams();
  const navigate = useNavigate();

  const baseURL = env.VITE_SERVER_URL;

  const categoryQuery = useQuery({
    queryKey: ["admin", "categories", categoryId],
    queryFn: async () => {
      const res = await fetch(`${baseURL}/v1/admin/categories/${categoryId}`, {
        credentials: "include",
      });
      return res.json();
    },
    enabled: !!categoryId,
  });

  const categoriesQuery = useCategoriesQuery();
  const updateCategory = useUpdateCategoryMutation();

  const allCategories = ((categoriesQuery.data?.data ?? []) as any[]).filter(
    (c) => c.id !== categoryId
  );

  const form = useForm({
    defaultValues: {
      name: "",
      slug: "",
      parentId: null as string | null,
      sortOrder: 0,
      seoTitle: "",
      seoDescription: "",
      active: true,
    },
    onSubmit: async ({ value }) => {
      try {
        await updateCategory.mutateAsync({
          id: categoryId,
          data: {
            ...value,
            parentId: value.parentId ?? undefined,
          },
        });
        toast.success("Category updated");
        navigate({
          to: "/categories/$categoryId",
          params: { categoryId },
        });
      } catch {
        toast.error("Failed to update category");
      }
    },
    validators: {
      onSubmit: ({ value }) => {
        const result = categorySchema.safeParse(value);
        return result.success ? undefined : result.error.issues.map((i) => i.message);
      },
    },
  });

  useEffect(() => {
    if (categoryQuery.data?.data) {
      const c = categoryQuery.data.data;
      form.setFieldValue("name", c.name);
      form.setFieldValue("slug", c.slug);
      form.setFieldValue("parentId", c.parentId ?? null);
      form.setFieldValue("sortOrder", c.sortOrder);
      form.setFieldValue("seoTitle", c.seoTitle ?? "");
      form.setFieldValue("seoDescription", c.seoDescription ?? "");
      form.setFieldValue("active", c.active);
    }
  }, [categoryQuery.data, form]);

  if (categoryQuery.isLoading) {
    return <div className="text-xs">Loading...</div>;
  }

  if (!categoryQuery.data?.data) {
    return <div className="text-xs">Category not found</div>;
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Edit Category"
        description="Update category details"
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
                    <p key={String(error)} className="text-xs text-red-500">
                      {String(error)}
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
                    <p key={String(error)} className="text-xs text-red-500">
                      {String(error)}
                    </p>
                  ))}
                </div>
              )}
            </form.Field>

            <form.Field name="parentId">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>Parent Category</Label>
                  <Select
                    value={field.state.value ?? ""}
                    onValueChange={(value) =>
                      field.handleChange(value === "" ? null : value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">None</SelectItem>
                      {allCategories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.Field>

            <form.Field name="sortOrder">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>Sort Order</Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="number"
                    value={String(field.state.value)}
                    onBlur={field.handleBlur}
                    onChange={(e) =>
                      field.handleChange(Number(e.target.value))
                    }
                  />
                  {field.state.meta.errors.map((error) => (
                    <p key={String(error)} className="text-xs text-red-500">
                      {String(error)}
                    </p>
                  ))}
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

            <form.Field name="active">
              {(field) => (
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={field.name}
                    checked={field.state.value}
                    onCheckedChange={(checked) =>
                      field.handleChange(checked === true)
                    }
                  />
                  <Label htmlFor={field.name}>Active</Label>
                </div>
              )}
            </form.Field>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  navigate({
                    to: "/categories/$categoryId",
                    params: { categoryId },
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
                    {isSubmitting ? "Saving..." : "Save Category"}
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
