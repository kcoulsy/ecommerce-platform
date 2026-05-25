import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@ecommerce-platform/design-system/primitives/card";
import { Button } from "@ecommerce-platform/design-system/primitives/button";
import { Input } from "@ecommerce-platform/design-system/primitives/input";
import { Label } from "@ecommerce-platform/design-system/primitives/label";
import { useForm } from "@tanstack/react-form";
import { Home, Mail, Pencil, Phone, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import z from "zod";

import { authClient } from "@/lib/auth-client";
import { EmptyState, ErrorState, PageLoadingState } from "@/modules/shared/components/async-state";

import {
  useAddressesQuery,
  useCreateAddressMutation,
  useCustomerQuery,
  useDeleteAddressMutation,
  useUpdateAddressMutation,
  useUpdateCustomerMutation,
} from "../hooks";
import type { AddressInput, CustomerAddress } from "../types";

type AuthClientWithUpdateUser = typeof authClient & {
  updateUser?: (
    input: { name?: string },
    options?: {
      onSuccess?: () => void;
      onError?: (error: { error: { message?: string; statusText?: string } }) => void;
    },
  ) => Promise<unknown>;
};

const addressDefaults: AddressInput = {
  type: "shipping",
  fullName: "",
  company: null,
  phone: null,
  line1: "",
  line2: null,
  city: "",
  region: null,
  postalCode: null,
  countryCode: "US",
  isDefaultShipping: false,
  isDefaultBilling: false,
};

export function AccountProfilePage() {
  const customerQuery = useCustomerQuery();
  const addressesQuery = useAddressesQuery();
  const updateCustomer = useUpdateCustomerMutation();
  const createAddress = useCreateAddressMutation();
  const updateAddress = useUpdateAddressMutation();
  const deleteAddress = useDeleteAddressMutation();
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);

  if (customerQuery.isPending || addressesQuery.isPending) {
    return <PageLoadingState />;
  }

  if (customerQuery.isError || addressesQuery.isError) {
    return (
      <ErrorState
        title="Account unavailable"
        message="We could not load your account details right now."
      />
    );
  }

  const customer = customerQuery.data;
  const addresses = addressesQuery.data ?? [];

  async function handleDeleteAddress(addressId: string) {
    try {
      await deleteAddress.mutateAsync(addressId);
      toast.success("Address removed");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to remove address");
    }
  }

  return (
    <div className="grid gap-6">
      <ProfileCard
        name={customer.user.name}
        email={customer.user.email}
        phone={customer.phone ?? ""}
        acceptsMarketingEmail={customer.preferences.acceptsMarketingEmail}
        acceptsMarketingSms={customer.preferences.acceptsMarketingSms}
        isSaving={updateCustomer.isPending}
        onSubmit={async (values) => {
          try {
            const updateUser = (authClient as AuthClientWithUpdateUser).updateUser;
            if (updateUser && values.name !== customer.user.name) {
              await updateUser({ name: values.name });
            }
            await updateCustomer.mutateAsync({
              phone: values.phone.trim() || null,
              acceptsMarketingEmail: values.acceptsMarketingEmail,
              acceptsMarketingSms: values.acceptsMarketingSms,
              marketingConsentAt:
                values.acceptsMarketingEmail || values.acceptsMarketingSms
                  ? new Date().toISOString()
                  : null,
              marketingConsentSource: "storefront-account",
            });
            void customerQuery.refetch();
            toast.success("Profile updated");
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Unable to update profile");
          }
        }}
      />

      <Card>
        <CardHeader>
          <CardTitle>Saved Addresses</CardTitle>
          <CardDescription>Manage delivery and billing addresses for faster checkout.</CardDescription>
          <CardAction>
            <Button
              variant="outline"
              onClick={() => {
                setEditingAddress(null);
                setShowAddressForm((current) => !current);
              }}
            >
              <Plus className="h-4 w-4" />
              Add Address
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="grid gap-4">
          {showAddressForm || editingAddress ? (
            <AddressForm
              address={editingAddress}
              isSaving={createAddress.isPending || updateAddress.isPending}
              onCancel={() => {
                setEditingAddress(null);
                setShowAddressForm(false);
              }}
              onSubmit={async (values) => {
                try {
                  if (editingAddress) {
                    await updateAddress.mutateAsync({
                      addressId: editingAddress.id,
                      values,
                    });
                    toast.success("Address updated");
                  } else {
                    await createAddress.mutateAsync(values);
                    toast.success("Address added");
                  }
                  setEditingAddress(null);
                  setShowAddressForm(false);
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : "Unable to save address");
                }
              }}
            />
          ) : null}

          {addresses.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {addresses.map((address) => (
                <article key={address.id} className="border border-border p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <Home className="h-4 w-4 text-muted-foreground" />
                        <p className="font-medium">{address.fullName}</p>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {address.company ? `${address.company}, ` : null}
                        {address.line1}
                        {address.line2 ? `, ${address.line2}` : null}
                        <br />
                        {[address.city, address.region, address.postalCode]
                          .filter(Boolean)
                          .join(", ")}
                        <br />
                        {address.countryCode}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                        {address.isDefaultShipping ? <span>Default shipping</span> : null}
                        {address.isDefaultBilling ? <span>Default billing</span> : null}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Edit address"
                        onClick={() => {
                          setEditingAddress(address);
                          setShowAddressForm(false);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Delete address"
                        onClick={() => void handleDeleteAddress(address.id)}
                        disabled={deleteAddress.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No saved addresses"
              message="Add a shipping address to speed through checkout next time."
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ProfileCard({
  name,
  email,
  phone,
  acceptsMarketingEmail,
  acceptsMarketingSms,
  isSaving,
  onSubmit,
}: {
  name: string;
  email: string;
  phone: string;
  acceptsMarketingEmail: boolean;
  acceptsMarketingSms: boolean;
  isSaving: boolean;
  onSubmit: (values: {
    name: string;
    phone: string;
    acceptsMarketingEmail: boolean;
    acceptsMarketingSms: boolean;
  }) => Promise<void>;
}) {
  const form = useForm({
    defaultValues: {
      name,
      phone,
      acceptsMarketingEmail,
      acceptsMarketingSms,
    },
    validators: {
      onSubmit: z.object({
        name: z.string().min(2, "Name must be at least 2 characters"),
        phone: z.string(),
        acceptsMarketingEmail: z.boolean(),
        acceptsMarketingSms: z.boolean(),
      }),
    },
    onSubmit: async ({ value }) => onSubmit(value),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>Your contact details and communication preferences.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void form.handleSubmit();
          }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <form.Field name="name">
              {(field) => (
                <div className="grid gap-2">
                  <Label htmlFor={field.name}>Full name</Label>
                  <Input
                    id={field.name}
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
            <div className="grid gap-2">
              <Label>Email</Label>
              <div className="flex h-8 items-center gap-2 border border-input px-2.5 text-xs text-muted-foreground">
                <Mail className="h-4 w-4" />
                {email}
              </div>
            </div>
            <form.Field name="phone">
              {(field) => (
                <div className="grid gap-2">
                  <Label htmlFor={field.name}>Phone</Label>
                  <div className="relative">
                    <Phone className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id={field.name}
                      className="pl-8"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                    />
                  </div>
                </div>
              )}
            </form.Field>
          </div>
          <div className="grid gap-3 border-t border-border pt-4">
            <form.Field name="acceptsMarketingEmail">
              {(field) => (
                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="size-4"
                    checked={field.state.value}
                    onChange={(event) => field.handleChange(event.target.checked)}
                  />
                  Email me about new arrivals and offers
                </label>
              )}
            </form.Field>
            <form.Field name="acceptsMarketingSms">
              {(field) => (
                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="size-4"
                    checked={field.state.value}
                    onChange={(event) => field.handleChange(event.target.checked)}
                  />
                  Text me about order updates and delivery reminders
                </label>
              )}
            </form.Field>
          </div>
          <div>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function AddressForm({
  address,
  isSaving,
  onCancel,
  onSubmit,
}: {
  address: CustomerAddress | null;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (values: AddressInput) => Promise<void>;
}) {
  const form = useForm({
    defaultValues: address ? addressToInput(address) : addressDefaults,
    validators: {
      onSubmit: z.object({
        type: z.enum(["shipping", "billing"]),
        fullName: z.string().min(1, "Full name is required"),
        company: z.string().nullable().optional(),
        phone: z.string().nullable().optional(),
        line1: z.string().min(1, "Address line 1 is required"),
        line2: z.string().nullable().optional(),
        city: z.string().min(1, "City is required"),
        region: z.string().nullable().optional(),
        postalCode: z.string().nullable().optional(),
        countryCode: z.string().length(2, "Use a 2-letter country code"),
        isDefaultShipping: z.boolean(),
        isDefaultBilling: z.boolean(),
      }),
    },
    onSubmit: async ({ value }) =>
      onSubmit({
        ...value,
        company: emptyToNull(value.company),
        phone: emptyToNull(value.phone),
        line2: emptyToNull(value.line2),
        region: emptyToNull(value.region),
        postalCode: emptyToNull(value.postalCode),
        countryCode: value.countryCode.toUpperCase(),
      }),
  });

  return (
    <form
      className="grid gap-4 border border-border p-4"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <form.Field name="fullName">
          {(field) => (
            <Field label="Full name" error={field.state.meta.errors[0]?.message}>
              <Input
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="type">
          {(field) => (
            <Field label="Type">
              <select
                className="h-8 border border-input bg-background px-2.5 text-xs"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value as AddressInput["type"])}
              >
                <option value="shipping">Shipping</option>
                <option value="billing">Billing</option>
              </select>
            </Field>
          )}
        </form.Field>
        {(["company", "phone", "line1", "line2", "city", "region", "postalCode", "countryCode"] as const).map(
          (name) => (
            <form.Field key={name} name={name}>
              {(field) => (
                <Field label={addressLabel(name)} error={field.state.meta.errors[0]?.message}>
                  <Input
                    value={field.state.value ?? ""}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                </Field>
              )}
            </form.Field>
          ),
        )}
      </div>
      <div className="flex flex-wrap gap-4">
        <form.Field name="isDefaultShipping">
          {(field) => (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4"
                checked={field.state.value}
                onChange={(event) => field.handleChange(event.target.checked)}
              />
              Default shipping
            </label>
          )}
        </form.Field>
        <form.Field name="isDefaultBilling">
          {(field) => (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4"
                checked={field.state.value}
                onChange={(event) => field.handleChange(event.target.checked)}
              />
              Default billing
            </label>
          )}
        </form.Field>
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Saving..." : address ? "Update Address" : "Add Address"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

function addressToInput(address: CustomerAddress): AddressInput {
  return {
    type: address.type,
    fullName: address.fullName,
    company: address.company,
    phone: address.phone,
    line1: address.line1,
    line2: address.line2,
    city: address.city,
    region: address.region,
    postalCode: address.postalCode,
    countryCode: address.countryCode,
    isDefaultShipping: address.isDefaultShipping,
    isDefaultBilling: address.isDefaultBilling,
  };
}

function emptyToNull(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function addressLabel(name: string) {
  const labels: Record<string, string> = {
    company: "Company",
    phone: "Phone",
    line1: "Address line 1",
    line2: "Address line 2",
    city: "City",
    region: "Region",
    postalCode: "Postal code",
    countryCode: "Country code",
  };

  return labels[name] ?? name;
}
