import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";
import { toast } from "sonner";
import z from "zod";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useCreateCollectionMutation } from "@/hooks/use-catalog";

export const Route = createFileRoute("/_authenticated/collections/new")({
  component: CollectionsNewPage,
});

const collectionSchema = z.object({
  name: z.string().min(1, "Name is required").max(160, "Max 160 characters"),
  slug: z.string().min(1, "Slug is required").max(180, "Max 180 characters"),
  description: z.string().max(10_000, "Max 10,000 characters").optional(),
  sortOrder: z.number().int().min(0).default(0),
  active: z.boolean().default(true),
});

function CollectionsNewPage() {
  const navigate = useNavigate();
  const createMutation = useCreateCollectionMutation();

  const form = useForm({
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      sortOrder: 0,
      active: true,
    },
    onSubmit: async ({ value }) => {
      createMutation.mutate(
        {
          name: value.name,
          slug: value.slug,
          description: value.description || undefined,
          sortOrder: value.sortOrder,
          active: value.active,
          productIds: [],
        },
        {
          onSuccess: (res) => {
            toast.success("Collection created");
            navigate({ to: `/collections/${res.data.id}` });
          },
          onError: () => {
            toast.error("Failed to create collection");
          },
        }
      );
    },
    validators: {
      onSubmit: ({ value }) => {
        const result = collectionSchema.safeParse(value);
        return result.success ? undefined : result.error.issues.map((i) => i.message);
      },
    },
  });

  return (
    <div className="space-y-4">
      <AdminPageHeader title="New Collection" description="Create a new product collection." />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
        className="max-w-xl space-y-4"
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
                <p key={String(error)} className="text-sm text-red-500">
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
                <p key={String(error)} className="text-sm text-red-500">
                  {String(error)}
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
              {field.state.meta.errors.map((error) => (
                <p key={String(error)} className="text-sm text-red-500">
                  {String(error)}
                </p>
              ))}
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
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(Number(e.target.value))}
              />
              {field.state.meta.errors.map((error) => (
                <p key={String(error)} className="text-sm text-red-500">
                  {String(error)}
                </p>
              ))}
            </div>
          )}
        </form.Field>

        <form.Field name="active">
          {(field) => (
            <div className="flex items-center space-x-2">
              <Checkbox
                id={field.name}
                checked={field.state.value}
                onCheckedChange={(checked) => field.handleChange(checked === true)}
              />
              <Label htmlFor={field.name}>Active</Label>
            </div>
          )}
        </form.Field>

        <form.Subscribe
          selector={(state) => ({ canSubmit: state.canSubmit, isSubmitting: state.isSubmitting })}
        >
          {({ canSubmit, isSubmitting }) => (
            <Button type="submit" disabled={!canSubmit || isSubmitting || createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create Collection"}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </div>
  );
}
