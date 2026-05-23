import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";
import { toast } from "sonner";
import z from "zod";

import { AdminPageHeader } from "@/components/admin-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCustomerQuery, useUpdateCustomerMutation } from "@/hooks/use-customers";

export const Route = createFileRoute("/_authenticated/customers/$customerId_/edit")({
  component: EditCustomerPage,
});

const customerSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.email("Invalid email address"),
  phone: z.string().min(1, "Phone is required"),
  status: z.string().min(1, "Status is required"),
});

function EditCustomerPage() {
  const { customerId } = Route.useParams();
  const navigate = useNavigate({ from: "/customers/$customerId/edit" });
  const { data, isLoading } = useCustomerQuery(customerId);
  const customer = data?.data;

  const updateMutation = useUpdateCustomerMutation();

  const form = useForm({
    defaultValues: {
      name: customer?.name ?? "",
      email: customer?.email ?? "",
      phone: customer?.phone ?? "",
      status: customer?.status ?? "active",
    },
    onSubmit: async ({ value }) => {
      await updateMutation.mutateAsync(
        { id: customerId, data: value },
        {
          onSuccess: () => {
            toast.success("Customer updated");
            navigate({ to: "/customers/$customerId", params: { customerId } });
          },
          onError: (error) => {
            toast.error(error.message || "Failed to update customer");
          },
        }
      );
    },
    validators: {
      onSubmit: ({ value }) => {
        const result = customerSchema.safeParse(value);
        return result.success ? undefined : result.error.issues.map((i) => i.message);
      },
    },
  });

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Edit Customer" description="Update customer information" />

      {isLoading && <p className="text-muted-foreground">Loading...</p>}

      {!isLoading && customer && (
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
                  <p key={String(error)} className="text-red-500">
                    {String(error)}
                  </p>
                ))}
              </div>
            )}
          </form.Field>

          <form.Field name="email">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Email</Label>
                <Input
                  id={field.name}
                  name={field.name}
                  type="email"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                {field.state.meta.errors.map((error) => (
                  <p key={String(error)} className="text-red-500">
                    {String(error)}
                  </p>
                ))}
              </div>
            )}
          </form.Field>

          <form.Field name="phone">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Phone</Label>
                <Input
                  id={field.name}
                  name={field.name}
                  type="tel"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                {field.state.meta.errors.map((error) => (
                  <p key={String(error)} className="text-red-500">
                    {String(error)}
                  </p>
                ))}
              </div>
            )}
          </form.Field>

          <form.Field name="status">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Status</Label>
                <Select
                  value={field.state.value}
                  onValueChange={(value) => field.handleChange(value)}
                >
                  <SelectTrigger id={field.name}>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
                {field.state.meta.errors.map((error) => (
                  <p key={String(error)} className="text-red-500">
                    {String(error)}
                  </p>
                ))}
              </div>
            )}
          </form.Field>

          <form.Subscribe
            selector={(state) => ({
              canSubmit: state.canSubmit,
              isSubmitting: state.isSubmitting,
            })}
          >
            {({ canSubmit, isSubmitting }) => (
              <Button type="submit" disabled={!canSubmit || isSubmitting || updateMutation.isPending}>
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            )}
          </form.Subscribe>
        </form>
      )}

      {!isLoading && !customer && (
        <p className="text-muted-foreground">Customer not found.</p>
      )}
    </div>
  );
}
