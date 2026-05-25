import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@ecommerce-platform/design-system/primitives/card";
import { Button } from "@ecommerce-platform/design-system/primitives/button";
import { Input } from "@ecommerce-platform/design-system/primitives/input";
import { Label } from "@ecommerce-platform/design-system/primitives/label";
import { useForm } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";
import { LogOut, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import z from "zod";

import { authClient } from "@/lib/auth-client";
import { ErrorState, PageLoadingState } from "@/modules/shared/components/async-state";

import { useCustomerQuery } from "../hooks";

type AuthClientWithPassword = typeof authClient & {
  changePassword?: (
    input: { currentPassword: string; newPassword: string; revokeOtherSessions?: boolean },
    options?: {
      onSuccess?: () => void;
      onError?: (error: { error: { message?: string; statusText?: string } }) => void;
    },
  ) => Promise<unknown>;
};

export function AccountSettingsPage() {
  const customerQuery = useCustomerQuery();
  const navigate = useNavigate();

  if (customerQuery.isPending) {
    return <PageLoadingState />;
  }

  if (customerQuery.isError) {
    return <ErrorState title="Settings unavailable" />;
  }

  const customer = customerQuery.data;

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Account Security</CardTitle>
          <CardDescription>Signed in as {customer.user.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-6 flex items-start gap-3 text-sm text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4" />
            <p>Your email address is managed by your sign-in account and is read-only here.</p>
          </div>
          <PasswordForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sign Out</CardTitle>
          <CardDescription>End this session on the storefront.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="outline"
            onClick={() => {
              void authClient.signOut({
                fetchOptions: {
                  onSuccess: () => {
                    void navigate({ to: "/" });
                  },
                },
              });
            }}
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function PasswordForm() {
  const changePassword = (authClient as AuthClientWithPassword).changePassword;
  const form = useForm({
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    validators: {
      onSubmit: z
        .object({
          currentPassword: z.string().min(8, "Current password is required"),
          newPassword: z.string().min(8, "New password must be at least 8 characters"),
          confirmPassword: z.string().min(8, "Confirm your new password"),
        })
        .refine((value) => value.newPassword === value.confirmPassword, {
          message: "Passwords do not match",
          path: ["confirmPassword"],
        }),
    },
    onSubmit: async ({ value }) => {
      if (!changePassword) {
        toast.error("Password changes are not available in this auth client.");
        return;
      }

      try {
        await changePassword({
          currentPassword: value.currentPassword,
          newPassword: value.newPassword,
          revokeOtherSessions: true,
        });
        form.reset();
        toast.success("Password updated");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to update password");
      }
    },
  });

  return (
    <form
      className="grid max-w-md gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      {(["currentPassword", "newPassword", "confirmPassword"] as const).map((name) => (
        <form.Field key={name} name={name}>
          {(field) => (
            <div className="grid gap-2">
              <Label htmlFor={field.name}>{passwordLabel(name)}</Label>
              <Input
                id={field.name}
                type="password"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
              {field.state.meta.errors.map((error) => (
                <p key={error?.message} className="text-xs text-destructive">
                  {error?.message}
                </p>
              ))}
            </div>
          )}
        </form.Field>
      ))}
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button type="submit" disabled={!changePassword || isSubmitting}>
            {isSubmitting ? "Updating..." : "Update Password"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}

function passwordLabel(name: string) {
  const labels: Record<string, string> = {
    currentPassword: "Current password",
    newPassword: "New password",
    confirmPassword: "Confirm new password",
  };

  return labels[name] ?? name;
}
