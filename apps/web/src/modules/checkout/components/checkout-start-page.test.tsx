import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const navigate = vi.fn();

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-router")>(
    "@tanstack/react-router",
  );

  return {
    ...actual,
    useNavigate: () => navigate,
  };
});

describe("CheckoutStartPage", () => {
  beforeEach(() => {
    navigate.mockReset();
    vi.stubGlobal("fetch", vi.fn());
  });

  test("shows an empty cart state without creating checkout", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        data: {
          id: "cart_1",
          userId: null,
          status: "active",
          currency: "USD",
          couponCode: null,
          shippingAddress: null,
          shippingMethod: null,
          subtotal: 0,
          discountTotal: 0,
          shippingTotal: 0,
          taxTotal: 0,
          total: 0,
          items: [],
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { CheckoutStartPage } = await import("./checkout-start-page");

    renderWithQueryClient(<CheckoutStartPage />);

    expect(await screen.findByText("Your cart is empty")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(new URL("/v1/cart", "http://localhost:3000"), {
      credentials: "include",
    });
  });

  test("starts checkout when the cart has items", async () => {
    const checkoutResponse = deferred<Response>();
    const fetchMock = vi.fn().mockImplementation((url: URL, init?: RequestInit) => {
      if (url.pathname === "/v1/cart") {
        return Promise.resolve(
          jsonResponse({
            data: {
              id: "cart_1",
              userId: null,
              status: "active",
              currency: "USD",
              couponCode: null,
              shippingAddress: null,
              shippingMethod: null,
              subtotal: 2500,
              discountTotal: 0,
              shippingTotal: 0,
              taxTotal: 0,
              total: 2500,
              items: [
                {
                  id: "citem_1",
                  cartId: "cart_1",
                  variantId: "var_1",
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
                  updatedAt: "2026-01-01T00:00:00.000Z",
                },
              ],
              createdAt: "2026-01-01T00:00:00.000Z",
              updatedAt: "2026-01-01T00:00:00.000Z",
            },
          }),
        );
      }

      return checkoutResponse.promise;
    });
    vi.stubGlobal("fetch", fetchMock);
    const { CheckoutStartPage } = await import("./checkout-start-page");

    renderWithQueryClient(<CheckoutStartPage />);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        new URL("/v1/checkout-sessions", "http://localhost:3000"),
        {
          method: "POST",
          credentials: "include",
          headers: undefined,
          body: undefined,
        },
      );
    });
    expect(navigate).not.toHaveBeenCalled();

    checkoutResponse.resolve(
      jsonResponse({
        data: {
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
        },
      }),
    );

    await waitFor(() => {
      expect(navigate).toHaveBeenCalledWith({
        to: "/checkout/$checkoutSessionId",
        params: { checkoutSessionId: "chk_1" },
        replace: true,
      });
    });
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

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });

  return { promise, resolve, reject };
}
