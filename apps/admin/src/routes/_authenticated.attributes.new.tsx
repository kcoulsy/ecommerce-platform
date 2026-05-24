import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";
import { toast } from "sonner";
import z from "zod";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateAttributeMutation } from "@/hooks/use-catalog";

export const Route = createFileRoute("/_authenticated/attributes/new")({
  component: AttributesNewPage,
});

const attributeSchema = z.object({
  name: z.string().min(1, "Name is required").max(120, "Max 120 characters"),
  slug: z.string().min(1, "Slug is required").max(140, "Max 140 characters"),
  valueType: z.enum(["text", "number", "boolean", "option"]),
  unit: z.string().max(32, "Max 32 characters").optional(),
});

type AttributeValueType = "text" | "number" | "boolean" | "option";

function AttributesNewPage() {
  const navigate = useNavigate();
  const createMutation = useCreateAttributeMutation();

  const form = useForm({
    defaultValues: {
      name: "",
      slug: "",
      valueType: "text" as AttributeValueType,
      unit: "",
    },
    onSubmit: async ({ value }) => {
      createMutation.mutate(
        {
          name: value.name,
          slug: value.slug,
          valueType: value.valueType,
          unit: value.unit.trim() || undefined,
        },
        {
          onSuccess: (res) => {
            toast.success("Attribute created");
            navigate({ to: `/attributes/${res.data.id}` });
          },
          onError: () => {
            toast.error("Failed to create attribute");
          },
        }
      );
    },
    validators: {
      onSubmit: ({ value }) => {
        const result = attributeSchema.safeParse(value);
        return result.success ? undefined : result.error.issues.map((issue) => issue.message);
      },
    },
  });

  return (
    <div className="space-y-4">
      <AdminPageHeader title="New Attribute" description="Create a new product attribute." />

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

        <form.Field name="valueType">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>Value Type</Label>
              <Select value={field.state.value} onValueChange={(value) => field.handleChange(value as any)}>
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

        <form.Subscribe
          selector={(state) => ({ canSubmit: state.canSubmit, isSubmitting: state.isSubmitting })}
        >
          {({ canSubmit, isSubmitting }) => (
            <Button type="submit" disabled={!canSubmit || isSubmitting || createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create Attribute"}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </div>
  );
}
