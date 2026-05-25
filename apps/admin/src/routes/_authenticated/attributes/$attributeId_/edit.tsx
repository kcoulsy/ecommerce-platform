import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";
import { toast } from "sonner";
import z from "zod";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAttributesQuery, useUpdateAttributeMutation } from "@/hooks/use-catalog";

export const Route = createFileRoute("/_authenticated/attributes/$attributeId_/edit")({
  component: AttributeEditPage,
});

const attributeSchema = z.object({
  name: z.string().min(1, "Name is required").max(120, "Max 120 characters"),
  slug: z.string().min(1, "Slug is required").max(140, "Max 140 characters"),
  valueType: z.enum(["text", "number", "boolean", "option"]),
  unit: z.string().max(32, "Max 32 characters").optional(),
});

function AttributeEditPage() {
  const { attributeId } = Route.useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useAttributesQuery();
  const updateMutation = useUpdateAttributeMutation();

  const attribute = (data?.data as any[] | undefined)?.find((a) => a.id === attributeId);

  const form = useForm({
    defaultValues: {
      name: attribute?.name ?? "",
      slug: attribute?.slug ?? "",
      valueType: (attribute?.valueType ?? "text") as "text" | "number" | "boolean" | "option",
      unit: attribute?.unit ?? "",
    },
    onSubmit: async ({ value }) => {
      updateMutation.mutate(
        {
          id: attributeId,
          data: {
            name: value.name,
            slug: value.slug,
            valueType: value.valueType,
            unit: value.unit.trim() || undefined,
          },
        },
        {
          onSuccess: () => {
            toast.success("Attribute updated");
            navigate({ to: `/attributes/${attributeId}` });
          },
          onError: () => {
            toast.error("Failed to update attribute");
          },
        }
      );
    },
    validators: {
      onSubmit: ({ value }) => {
        const result = attributeSchema.safeParse(value);
        return result.success ? undefined : result.error.issues.map((i) => i.message);
      },
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <AdminPageHeader title="Edit Attribute" />
        <div className="h-40 animate-pulse bg-muted" />
      </div>
    );
  }

  if (!attribute) {
    return (
      <div className="space-y-4">
        <AdminPageHeader title="Edit Attribute" />
        <p className="text-muted-foreground">Attribute not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Edit Attribute" description="Update attribute details." />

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
                value={field.state.value as string}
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
                value={field.state.value as string}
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

        <form.Field name="valueType">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>Value Type</Label>
              <Select value={field.state.value as string} onValueChange={(value) => field.handleChange(value as any)}>
                <SelectTrigger id={field.name}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="text">Text</SelectItem>
                  <SelectItem value="number">Number</SelectItem>
                  <SelectItem value="boolean">Boolean</SelectItem>
                  <SelectItem value="option">Option</SelectItem>
                </SelectContent>
              </Select>
              {field.state.meta.errors.map((error) => (
                <p key={String(error)} className="text-sm text-red-500">
                  {String(error)}
                </p>
              ))}
            </div>
          )}
        </form.Field>

        <form.Field name="unit">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>Unit</Label>
              <Input
                id={field.name}
                name={field.name}
                value={field.state.value as string}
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

        <form.Subscribe
          selector={(state) => ({ canSubmit: state.canSubmit, isSubmitting: state.isSubmitting })}
        >
          {({ canSubmit, isSubmitting }) => (
            <Button type="submit" disabled={!canSubmit || isSubmitting || updateMutation.isPending}>
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </div>
  );
}
