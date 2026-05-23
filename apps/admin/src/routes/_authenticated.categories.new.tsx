import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";
import { useCategoriesQuery, useCreateCategoryMutation } from "@/hooks/use-catalog";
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

export const Route = createFileRoute("/_authenticated/categories/new")({
  component: NewCategoryPage,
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

function NewCategoryPage() {
  const navigate = useNavigate();
  const createCategory = useCreateCategoryMutation();
  const categoriesQuery = useCategoriesQuery();
  const allCategories = (categoriesQuery.data?.data ?? []) as any[];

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
        const result = await createCategory.mutateAsync({
          ...value,
          parentId: value.parentId ?? undefined,
        });
        toast.success("Category created");
        navigate({
          to: "/categories/$categoryId",
          params: { categoryId: result.data.id },
        });
      } catch {
        toast.error("Failed to create category");
      }
    },
    validators: {
      onSubmit: ({ value }) => {
        const result = categorySchema.safeParse(value);
        return result.success ? undefined : result.error.issues.map((i) => i.message);
      },
    },
  });

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="New Category"
        description="Create a new category"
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
                onClick={() => navigate({ to: "/categories" })}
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
                    {isSubmitting ? "Creating..." : "Create Category"}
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
