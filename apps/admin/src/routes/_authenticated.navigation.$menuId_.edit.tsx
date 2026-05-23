import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";
import { useForm } from "@tanstack/react-form";
import z from "zod";
import { useNavigationMenuQuery, useUpdateNavigationMenuMutation } from "@/hooks/use-navigation";
import { AdminPageHeader } from "@/components/admin-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/navigation/$menuId_/edit")({
  component: EditNavigationPage,
});

const menuSchema = z.object({
  handle: z.string().min(1, "Handle is required"),
  title: z.string().min(1, "Title is required"),
  active: z.boolean(),
});

function EditNavigationPage() {
  const { menuId } = Route.useParams();
  const navigate = useNavigate();
  const { data, status } = useNavigationMenuQuery(menuId);
  const updateMenu = useUpdateNavigationMenuMutation();

  const menu = data?.data;

  const form = useForm({
    defaultValues: {
      handle: menu?.handle ?? "",
      title: menu?.title ?? "",
      active: menu?.active ?? false,
    },
    onSubmit: async ({ value }) => {
      await updateMenu.mutateAsync(
        {
          id: menuId,
          data: {
            handle: value.handle,
            title: value.title,
            active: value.active,
          },
        },
        {
          onSuccess: () => {
            toast.success("Navigation menu updated");
            navigate({ to: "/navigation" });
          },
          onError: () => {
            toast.error("Failed to update navigation menu");
          },
        }
      );
    },
    validators: {
      onSubmit: ({ value }) => {
        const result = menuSchema.safeParse(value);
        return result.success ? undefined : result.error.issues.map((i) => i.message);
      },
    },
  });

  useEffect(() => {
    if (menu) {
      form.setFieldValue("handle", menu.handle);
      form.setFieldValue("title", menu.title);
      form.setFieldValue("active", menu.active);
    }
  }, [menu, form]);

  if (status === "pending") {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (status === "error") {
    return <p className="text-destructive">Failed to load navigation menu.</p>;
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Edit Navigation Menu" description="Update menu metadata." />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
        className="max-w-lg space-y-4"
      >
        <form.Field name="handle">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>Handle</Label>
              <Input
                id={field.name}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {field.state.meta.errors.map((error) => (
                <p key={String(error)} className="text-destructive text-xs">
                  {String(error)}
                </p>
              ))}
            </div>
          )}
        </form.Field>

        <form.Field name="title">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>Title</Label>
              <Input
                id={field.name}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {field.state.meta.errors.map((error) => (
                <p key={String(error)} className="text-destructive text-xs">
                  {String(error)}
                </p>
              ))}
            </div>
          )}
        </form.Field>

        <form.Field name="active">
          {(field) => (
            <div className="flex items-center gap-2">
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
            <Button type="submit" disabled={!canSubmit || isSubmitting || updateMenu.isPending}>
              {updateMenu.isPending ? "Saving..." : "Save Changes"}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </div>
  );
}
