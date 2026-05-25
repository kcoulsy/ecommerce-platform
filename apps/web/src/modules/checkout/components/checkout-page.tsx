import { Button } from "@ecommerce-platform/design-system/primitives/button";
import { Input } from "@ecommerce-platform/design-system/primitives/input";
import { Label } from "@ecommerce-platform/design-system/primitives/label";
import { env } from "@ecommerce-platform/env/web";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { Link } from "@tanstack/react-router";
import {
  useState,
  type Dispatch,
  type FormEvent,
  type ReactNode,
  type SetStateAction,
} from "react";

import {
  EmptyState,
  ErrorState,
  HomeLinkButton,
  PageLoadingState,
} from "@/modules/shared/components/async-state";

import {
  useCheckoutSession,
  useCreateCheckoutPaymentIntent,
  useUpdateCheckoutShippingAddress,
  useUpdateCheckoutShippingMethod,
} from "../hooks";
import type {
  CheckoutAddress,
  CheckoutSession,
  CheckoutShippingMethod,
} from "../types";
import { formatMoney } from "./money";
import { CheckoutOrderSummary } from "./order-summary";

const stripePromise = env.VITE_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(env.VITE_STRIPE_PUBLISHABLE_KEY)
  : null;

const shippingMethods = [
  {
    id: "standard",
    name: "Standard",
    description: "Reliable delivery for everyday orders.",
  },
  {
    id: "express",
    name: "Express",
    description: "Priority delivery when the order needs to move quickly.",
  },
  {
    id: "free",
    name: "Free",
    description: "No shipping charge where available.",
  },
] satisfies NonNullable<CheckoutShippingMethod>[];

type AddressFormState = {
  name: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  phone: string;
};

export function CheckoutPage({
  checkoutSessionId,
}: {
  checkoutSessionId: string;
}) {
  const checkoutSessionQuery = useCheckoutSession(checkoutSessionId);

  if (checkoutSessionQuery.isPending) return <PageLoadingState />;

  if (checkoutSessionQuery.isError) {
    return (
      <ErrorState
        title="Checkout unavailable"
        message={
          checkoutSessionQuery.error instanceof Error
            ? checkoutSessionQuery.error.message
            : "We could not load this checkout."
        }
        action={<HomeLinkButton />}
      />
    );
  }

  const checkoutSession = checkoutSessionQuery.data;

  if (!checkoutSession || checkoutSession.items.length === 0) {
    return (
      <EmptyState
        title="Nothing to check out"
        message="Add products to your cart before starting checkout."
        action={<HomeLinkButton />}
      />
    );
  }

  if (
    checkoutSession.status === "failed" ||
    checkoutSession.status === "expired"
  ) {
    return (
      <ErrorState
        title={
          checkoutSession.status === "expired"
            ? "Checkout expired"
            : "Checkout failed"
        }
        message="Start a fresh checkout from your cart to continue."
        action={<HomeLinkButton />}
      />
    );
  }

  return (
    <main className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:px-8">
      <section className="min-w-0">
        <Link
          to="/category/$slug"
          params={{ slug: "all" }}
          className="text-sm text-muted-foreground hover:underline"
        >
          Continue shopping
        </Link>
        <h1 className="mt-4 text-3xl font-medium">Checkout</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Inventory is reserved until{" "}
          {new Date(checkoutSession.expiresAt).toLocaleTimeString()}.
        </p>
        <CheckoutForm checkoutSession={checkoutSession} />
      </section>
      <CheckoutOrderSummary checkoutSession={checkoutSession} />
    </main>
  );
}

function CheckoutForm({
  checkoutSession,
}: {
  checkoutSession: CheckoutSession;
}) {
  const updateAddress = useUpdateCheckoutShippingAddress(checkoutSession.id);
  const updateShippingMethod = useUpdateCheckoutShippingMethod(
    checkoutSession.id,
  );
  const createPaymentIntent = useCreateCheckoutPaymentIntent(
    checkoutSession.id,
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [address, setAddress] = useState<AddressFormState>(() =>
    addressToFormState(checkoutSession.shippingAddress),
  );
  const [shippingMethodId, setShippingMethodId] = useState(
    checkoutSession.shippingMethod?.id ?? "standard",
  );
  const isSaving =
    updateAddress.isPending ||
    updateShippingMethod.isPending ||
    createPaymentIntent.isPending;
  const paymentReady = Boolean(checkoutSession.paymentClientSecret);

  async function handleContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const normalizedAddress = formStateToAddress(address);

    if (
      !normalizedAddress.line1 ||
      !normalizedAddress.city ||
      !normalizedAddress.postalCode
    ) {
      setFormError("Enter a complete shipping address.");
      return;
    }

    if (!normalizedAddress.country || normalizedAddress.country.length !== 2) {
      setFormError("Use a two-letter country code.");
      return;
    }

    const shippingMethod = shippingMethods.find(
      (method) => method.id === shippingMethodId,
    );

    if (!shippingMethod) {
      setFormError("Choose a shipping method.");
      return;
    }

    try {
      await updateAddress.mutateAsync(normalizedAddress);
      await updateShippingMethod.mutateAsync(shippingMethod);
      await createPaymentIntent.mutateAsync();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not prepare payment.",
      );
    }
  }

  return (
    <div className="mt-8 space-y-8">
      <form className="space-y-8" onSubmit={handleContinue}>
        <section className="border border-border p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-medium">Shipping address</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Used for tax, delivery options, and order updates.
              </p>
            </div>
            {checkoutSession.shippingAddress ? (
              <span className="text-xs font-medium uppercase text-muted-foreground">
                Saved
              </span>
            ) : null}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Full name" id="checkout-name">
              <Input
                id="checkout-name"
                value={address.name}
                onChange={(event) =>
                  setAddressField(setAddress, "name", event.target.value)
                }
                autoComplete="name"
              />
            </Field>
            <Field label="Phone" id="checkout-phone">
              <Input
                id="checkout-phone"
                value={address.phone}
                onChange={(event) =>
                  setAddressField(setAddress, "phone", event.target.value)
                }
                autoComplete="tel"
              />
            </Field>
            <Field
              label="Address line 1"
              id="checkout-line1"
              className="sm:col-span-2"
            >
              <Input
                id="checkout-line1"
                value={address.line1}
                onChange={(event) =>
                  setAddressField(setAddress, "line1", event.target.value)
                }
                autoComplete="address-line1"
                required
              />
            </Field>
            <Field
              label="Address line 2"
              id="checkout-line2"
              className="sm:col-span-2"
            >
              <Input
                id="checkout-line2"
                value={address.line2}
                onChange={(event) =>
                  setAddressField(setAddress, "line2", event.target.value)
                }
                autoComplete="address-line2"
              />
            </Field>
            <Field label="City" id="checkout-city">
              <Input
                id="checkout-city"
                value={address.city}
                onChange={(event) =>
                  setAddressField(setAddress, "city", event.target.value)
                }
                autoComplete="address-level2"
                required
              />
            </Field>
            <Field label="Region" id="checkout-region">
              <Input
                id="checkout-region"
                value={address.region}
                onChange={(event) =>
                  setAddressField(setAddress, "region", event.target.value)
                }
                autoComplete="address-level1"
              />
            </Field>
            <Field label="Postal code" id="checkout-postal-code">
              <Input
                id="checkout-postal-code"
                value={address.postalCode}
                onChange={(event) =>
                  setAddressField(setAddress, "postalCode", event.target.value)
                }
                autoComplete="postal-code"
                required
              />
            </Field>
            <Field label="Country code" id="checkout-country">
              <Input
                id="checkout-country"
                value={address.country}
                onChange={(event) =>
                  setAddressField(setAddress, "country", event.target.value)
                }
                autoComplete="country"
                maxLength={2}
                required
              />
            </Field>
          </div>
        </section>

        <section className="border border-border p-4">
          <h2 className="text-base font-medium">Shipping method</h2>
          <div className="mt-4 space-y-3">
            {shippingMethods.map((method) => (
              <label
                key={method.id}
                className="flex cursor-pointer items-start gap-3 border border-border p-3 has-[:checked]:border-foreground"
              >
                <input
                  type="radio"
                  name="shipping-method"
                  value={method.id}
                  checked={shippingMethodId === method.id}
                  onChange={() => setShippingMethodId(method.id)}
                  className="mt-1"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">
                    {method.name}
                  </span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">
                    {method.description}
                  </span>
                </span>
                <span className="text-sm font-medium">
                  {method.id === "express"
                    ? formatMoney(1500, checkoutSession.currency)
                    : method.id === "standard"
                      ? formatMoney(500, checkoutSession.currency)
                      : formatMoney(0, checkoutSession.currency)}
                </span>
              </label>
            ))}
          </div>
        </section>

        {formError ? (
          <p className="text-sm text-destructive">{formError}</p>
        ) : null}

        {!paymentReady ? (
          <Button type="submit" size="lg" disabled={isSaving}>
            {isSaving ? "Preparing payment..." : "Continue to payment"}
          </Button>
        ) : null}
      </form>

      {paymentReady ? (
        <section className="border border-border p-4">
          <h2 className="text-base font-medium">Payment</h2>
          {stripePromise ? (
            <Elements
              stripe={stripePromise}
              options={{
                clientSecret: checkoutSession.paymentClientSecret!,
                appearance: { theme: "stripe" },
              }}
            >
              <CheckoutPaymentForm checkoutSessionId={checkoutSession.id} />
            </Elements>
          ) : (
            <p className="mt-4 text-sm text-destructive">
              Stripe is not configured for this storefront.
            </p>
          )}
        </section>
      ) : null}
    </div>
  );
}

function CheckoutPaymentForm({
  checkoutSessionId,
}: {
  checkoutSessionId: string;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!stripe || !elements) return;

    setIsSubmitting(true);
    const result = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: new URL(
          `/checkout/${checkoutSessionId}/complete`,
          window.location.origin,
        ).toString(),
      },
    });

    if (result.error) {
      setError(result.error.message ?? "Payment could not be completed.");
      setIsSubmitting(false);
    }
  }

  return (
    <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
      <PaymentElement />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button
        type="submit"
        size="lg"
        disabled={!stripe || !elements || isSubmitting}
      >
        {isSubmitting ? "Confirming..." : "Pay now"}
      </Button>
    </form>
  );
}

function Field({
  children,
  className,
  id,
  label,
}: {
  children: ReactNode;
  className?: string;
  id: string;
  label: string;
}) {
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function addressToFormState(address: CheckoutAddress): AddressFormState {
  return {
    name: address?.name ?? "",
    line1: address?.line1 ?? "",
    line2: address?.line2 ?? "",
    city: address?.city ?? "",
    region: address?.region ?? "",
    postalCode: address?.postalCode ?? "",
    country: address?.country ?? "GB",
    phone: address?.phone ?? "",
  };
}

function formStateToAddress(
  address: AddressFormState,
): NonNullable<CheckoutAddress> {
  return {
    name: optional(address.name),
    line1: optional(address.line1),
    line2: optional(address.line2),
    city: optional(address.city),
    region: optional(address.region),
    postalCode: optional(address.postalCode),
    country: optional(address.country.toUpperCase()),
    phone: optional(address.phone),
  };
}

function setAddressField(
  setAddress: Dispatch<SetStateAction<AddressFormState>>,
  field: keyof AddressFormState,
  value: string,
) {
  setAddress((current) => ({ ...current, [field]: value }));
}

function optional(value: string) {
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}
