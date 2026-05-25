import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-router")>(
    "@tanstack/react-router",
  );

  return {
    ...actual,
    Link: ({ children }: { children: ReactNode }) => children,
  };
});

describe("CheckoutCompletePage", () => {
  beforeEach(() => {
    vi.useRealTimers();
    vi.stubGlobal("fetch", vi.fn());
  });

  test("shows pending confirmation state", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ data: { status: "pending", order: null } })),
    );
    const { CheckoutCompletePage } = await import("./checkout-complete-page");

    renderWithQueryClient(<CheckoutCompletePage checkoutSessionId="chk_1" />);

    expect(await screen.findByRole("heading", { name: "Confirming your payment" })).toBeInTheDocument();
  });

  test("shows a timeout state when payment remains pending", async () => {
    vi.useFakeTimers();
    const { CheckoutCompletePage } = await import("./checkout-complete-page");
    const { checkoutOrderResultQueryKey } = await import("../hooks");
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    queryClient.setQueryData(checkoutOrderResultQueryKey("chk_1"), {
      data: { status: "pending", order: null },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <CheckoutCompletePage checkoutSessionId="chk_1" />
      </QueryClientProvider>,
    );

    expect(screen.getByRole("heading", { name: "Confirming your payment" })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(screen.getByRole("heading", { name: "Still confirming your order" })).toBeInTheDocument();
  });

  test("shows confirmed order details", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          data: {
            status: "completed",
            order: {
              id: "ord_1",
              orderNumber: "EP-1001",
              checkoutSessionId: "chk_1",
              cartId: "cart_1",
              userId: null,
              customerId: null,
              status: "paid",
              paymentStatus: "paid",
              fulfillmentStatus: "unfulfilled",
              currency: "USD",
              couponCode: null,
              shippingAddress: null,
              billingAddress: null,
              shippingMethod: null,
              subtotal: 2500,
              discountTotal: 0,
              shippingTotal: 500,
              taxTotal: 0,
              total: 3000,
              paymentProvider: "stripe",
              paymentIntentId: "pi_1",
              placedAt: "2026-01-01T00:00:00.000Z",
              items: [
                {
                  id: "ordi_1",
                  orderId: "ord_1",
                  checkoutSessionItemId: "chki_1",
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
                  quantityFulfilled: 0,
                  quantityRefunded: 0,
                  createdAt: "2026-01-01T00:00:00.000Z",
                },
              ],
              createdAt: "2026-01-01T00:00:00.000Z",
              updatedAt: "2026-01-01T00:00:00.000Z",
            },
          },
        }),
      ),
    );
    const { CheckoutCompletePage } = await import("./checkout-complete-page");

    renderWithQueryClient(<CheckoutCompletePage checkoutSessionId="chk_1" />);

    expect(await screen.findByRole("heading", { name: "Thank you for your order" })).toBeInTheDocument();
    expect(screen.getByText(/EP-1001/)).toBeInTheDocument();
  });

  test("shows failed payment state", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ data: { status: "failed", order: null } })),
    );
    const { CheckoutCompletePage } = await import("./checkout-complete-page");

    renderWithQueryClient(<CheckoutCompletePage checkoutSessionId="chk_1" />);

    expect(await screen.findByText("Payment was not completed")).toBeInTheDocument();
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
