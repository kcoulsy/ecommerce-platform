import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";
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
import { useCreateCustomerMutation } from "@/hooks/use-customers";

export const Route = createFileRoute("/_authenticated/customers/new")({
  component: NewCustomerPage,
});

const customerSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  phone: z.string().optional(),
  status: z.enum(["active", "disabled"]),
  acceptsMarketingEmail: z.boolean(),
  acceptsMarketingSms: z.boolean(),
});

function NewCustomerPage() {
  const navigate = useNavigate({ from: "/customers/new" });
  const createMutation = useCreateCustomerMutation();

  const form = useForm({
    defaultValues: {
      userId: "",
      phone: "",
      status: "active",
      acceptsMarketingEmail: false,
      acceptsMarketingSms: false,
    },
    onSubmit: async ({ value }) => {
      await createMutation.mutateAsync(
        {
          ...value,
          phone: value.phone || null,
          marketingConsentAt: value.acceptsMarketingEmail ? new Date().toISOString() : null,
          marketingConsentSource: value.acceptsMarketingEmail ? "admin" : null,
        },
        {
          onSuccess: () => {
            toast.success("Customer created");
            void navigate({ to: "/customers" });
          },
          onError: (error) => {
            toast.error(error.message || "Failed to create customer");
          },
        },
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
      <AdminPageHeader title="New Customer" description="Create a new customer" />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void form.handleSubmit();
        }}
        className="space-y-4"
      >
        <form.Field name="userId">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>User ID</Label>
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
                onValueChange={(value) => field.handleChange(value!)}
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
            <Button type="submit" disabled={!canSubmit || isSubmitting || createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create Customer"}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </div>
  );
}
