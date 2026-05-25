import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";
import { useEffect } from "react";
import { toast } from "sonner";
import z from "zod";

import { AdminPageHeader } from "@/components/admin-page-header";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
  phone: z.string().optional(),
  status: z.enum(["active", "disabled"]),
  acceptsMarketingEmail: z.boolean(),
  acceptsMarketingSms: z.boolean(),
});

function EditCustomerPage() {
  const { customerId } = Route.useParams();
  const navigate = useNavigate({ from: "/customers/$customerId/edit" });
  const { data, isLoading } = useCustomerQuery(customerId);
  const customer = data?.data;

  const updateMutation = useUpdateCustomerMutation();

  const form = useForm({
    defaultValues: {
      phone: customer?.phone ?? "",
      status: customer?.status ?? "active",
      acceptsMarketingEmail: customer?.preferences?.acceptsMarketingEmail ?? false,
      acceptsMarketingSms: customer?.preferences?.acceptsMarketingSms ?? false,
    },
    onSubmit: async ({ value }) => {
      await updateMutation.mutateAsync(
        {
          id: customerId,
          data: {
            ...value,
            phone: value.phone || null,
            marketingConsentAt: value.acceptsMarketingEmail ? new Date().toISOString() : null,
            marketingConsentSource: value.acceptsMarketingEmail ? "admin" : null,
          },
        },
        {
          onSuccess: () => {
            toast.success("Customer updated");
            void navigate({ to: "/customers/$customerId", params: { customerId } });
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

  useEffect(() => {
    if (!customer) {
      return;
    }

    form.setFieldValue("phone", customer.phone ?? "");
    form.setFieldValue("status", customer.status ?? "active");
    form.setFieldValue("acceptsMarketingEmail", customer.preferences?.acceptsMarketingEmail ?? false);
    form.setFieldValue("acceptsMarketingSms", customer.preferences?.acceptsMarketingSms ?? false);
  }, [customer, form]);

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Edit Customer" description="Update customer information" />

      {isLoading && <p className="text-muted-foreground">Loading...</p>}

      {!isLoading && customer && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void form.handleSubmit();
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={customer.user?.name ?? ""} disabled />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={customer.user?.email ?? ""} disabled />
            </div>
          </div>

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
                    <SelectItem value="disabled">Disabled</SelectItem>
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

          <div className="grid gap-4 sm:grid-cols-2">
            <form.Field name="acceptsMarketingEmail">
              {(field) => (
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={field.state.value}
                    onCheckedChange={(checked) => field.handleChange(checked === true)}
                  />
                  Marketing email
                </label>
              )}
            </form.Field>
            <form.Field name="acceptsMarketingSms">
              {(field) => (
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={field.state.value}
                    onCheckedChange={(checked) => field.handleChange(checked === true)}
                  />
                  Marketing SMS
                </label>
              )}
            </form.Field>
          </div>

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
