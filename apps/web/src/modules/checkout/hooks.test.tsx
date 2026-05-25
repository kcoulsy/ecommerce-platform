import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const checkoutSession = {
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
  items: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("checkout hooks", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  test("create and update hooks call checkout endpoints with credentials", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementation(() => Promise.resolve(jsonResponse({ data: checkoutSession })));
    vi.stubGlobal("fetch", fetchMock);

    const {
      checkoutSessionQueryKey,
      useCreateCheckoutPaymentIntent,
      useCreateCheckoutSession,
      useUpdateCheckoutShippingAddress,
      useUpdateCheckoutShippingMethod,
    } = await import("./hooks");
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const create = renderHook(() => useCreateCheckoutSession(), { wrapper });
    const address = renderHook(() => useUpdateCheckoutShippingAddress("chk_1"), { wrapper });
    const method = renderHook(() => useUpdateCheckoutShippingMethod("chk_1"), { wrapper });
    const payment = renderHook(() => useCreateCheckoutPaymentIntent("chk_1"), { wrapper });

    await act(async () => {
      await create.result.current.mutateAsync();
      await address.result.current.mutateAsync({ line1: "1 Market Street", city: "London", country: "GB" });
      await method.result.current.mutateAsync({ id: "standard", name: "Standard" });
      await payment.result.current.mutateAsync();
    });

    expect(fetchMock).toHaveBeenNthCalledWith(1, new URL("/v1/checkout-sessions", "http://localhost:3000"), {
      method: "POST",
      credentials: "include",
      headers: undefined,
      body: undefined,
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      new URL("/v1/checkout-sessions/chk_1/shipping-address", "http://localhost:3000"),
      {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ line1: "1 Market Street", city: "London", country: "GB" }),
      },
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      new URL("/v1/checkout-sessions/chk_1/shipping-method", "http://localhost:3000"),
      {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "standard", name: "Standard" }),
      },
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      new URL("/v1/checkout-sessions/chk_1/payment-intent", "http://localhost:3000"),
      {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idempotencyKey: "storefront:chk_1:payment-intent" }),
      },
    );
    expect(queryClient.getQueryData(checkoutSessionQueryKey("chk_1"))).toEqual({
      data: checkoutSession,
    });
  });
});

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
