import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("@ecommerce-platform/env/web", () => ({
  env: {
    VITE_SERVER_URL: "http://localhost:3000",
    VITE_STRIPE_PUBLISHABLE_KEY: "pk_test_123",
  },
}));

vi.mock("@stripe/stripe-js", () => ({
  loadStripe: vi.fn(() => Promise.resolve({})),
}));

vi.mock("@stripe/react-stripe-js", () => ({
  Elements: ({ children }: { children: ReactNode }) => children,
  PaymentElement: () => "Secure payment form",
  useElements: () => ({}),
  useStripe: () => ({
    confirmPayment: vi.fn(),
  }),
}));

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-router")>(
    "@tanstack/react-router",
  );

  return {
    ...actual,
    Link: ({ children }: { children: ReactNode }) => children,
  };
});

const baseCheckoutSession = {
  id: "chk_1",
  cartId: "cart_1",
  userId: null,
  status: "created",
  currency: "USD",
  couponCode: null,
  shippingAddress: null,
  shippingMethod: null,
  subtotal: 2500,
  discountTotal: 0,
  shippingTotal: 0,
  taxTotal: 0,
  total: 2500,
  paymentProvider: null,
  paymentIntentId: null,
  paymentClientSecret: null,
  expiresAt: "2026-01-01T00:30:00.000Z",
  items: [
    {
      id: "chki_1",
      checkoutSessionId: "chk_1",
      cartItemId: "citem_1",
      variantId: "var_1",
      reservationId: "res_1",
      quantity: 1,
      unitPrice: 2500,
      currency: "USD",
      productName: "Oak chair",
      productSlug: "oak-chair",
      variantSku: "OAK-CHAIR",
      variantTitle: "Finish: Oak",
      imageUrl: null,
      lineTotal: 2500,
      createdAt: "2026-01-01T00:00:00.000Z",
    },
  ],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("CheckoutPage", () => {
  beforeEach(() => {
    vi.useRealTimers();
    vi.stubGlobal("fetch", vi.fn());
  });

  test("gates Stripe payment until address and shipping are saved", async () => {
    const fetchMock = vi.fn().mockImplementation((url: URL, init?: RequestInit) => {
      const path = url.pathname;

      if (path === "/v1/checkout-sessions/chk_1" && !init?.method) {
        return Promise.resolve(jsonResponse({ data: baseCheckoutSession }));
      }

      if (path.endsWith("/shipping-address")) {
        return Promise.resolve(
          jsonResponse({
            data: {
              ...baseCheckoutSession,
              status: "shipping_selected",
              shippingAddress: { line1: "1 Market Street", city: "London", postalCode: "SW1A 1AA", country: "GB" },
            },
          }),
        );
      }

      if (path.endsWith("/shipping-method")) {
        return Promise.resolve(
          jsonResponse({
            data: {
              ...baseCheckoutSession,
              status: "shipping_selected",
              shippingMethod: { id: "standard", name: "Standard" },
              shippingTotal: 500,
              taxTotal: 100,
              total: 3100,
            },
          }),
        );
      }

      return Promise.resolve(
        jsonResponse({
          data: {
            ...baseCheckoutSession,
            status: "payment_required",
            shippingAddress: { line1: "1 Market Street", city: "London", postalCode: "SW1A 1AA", country: "GB" },
            shippingMethod: { id: "standard", name: "Standard" },
            paymentProvider: "stripe",
            paymentIntentId: "pi_1",
            paymentClientSecret: "pi_1_secret_123",
          },
        }),
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const { CheckoutPage } = await import("./checkout-page");

    renderWithQueryClient(<CheckoutPage checkoutSessionId="chk_1" />);

    expect(await screen.findByRole("heading", { name: "Checkout" })).toBeInTheDocument();
    expect(screen.queryByText("Secure payment form")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Address line 1"), {
      target: { value: "1 Market Street" },
    });
    fireEvent.change(screen.getByLabelText("City"), { target: { value: "London" } });
    fireEvent.change(screen.getByLabelText("Postal code"), {
      target: { value: "SW1A 1AA" },
    });
    fireEvent.change(screen.getByLabelText("Country code"), { target: { value: "GB" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));

    expect(await screen.findByText("Secure payment form")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      new URL("/v1/checkout-sessions/chk_1/payment-intent", "http://localhost:3000"),
      expect.objectContaining({
        method: "POST",
        credentials: "include",
      }),
    );
  });
});

function renderWithQueryClient(children: ReactNode) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>);
}

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
