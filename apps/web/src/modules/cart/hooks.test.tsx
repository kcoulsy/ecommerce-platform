import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const cart = {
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
      variantSku: "CHAIR-OAK",
      variantTitle: "Finish: Oak",
      imageUrl: null,
      lineTotal: 2500,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  ],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("cart hooks", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  test("loads the persisted cart with credentials", async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse({ data: cart })));
    vi.stubGlobal("fetch", fetchMock);
    const { useCartQuery } = await import("./hooks");
    const wrapper = queryWrapper();

    const { result } = renderHook(() => useCartQuery(), { wrapper });

    await waitFor(() => expect(result.current.data?.id).toBe("cart_1"));
    expect(fetchMock).toHaveBeenCalledWith(
      new URL("/v1/cart", "http://localhost:3000"),
      { credentials: "include" },
    );
  });

  test("add, update, and remove mutations send backend cart item requests", async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse({ data: cart })));
    vi.stubGlobal("fetch", fetchMock);
    const { cartQueryKey, useAddCartItem, useRemoveCartItem, useUpdateCartItem } =
      await import("./hooks");
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const add = renderHook(() => useAddCartItem(), { wrapper });
    const update = renderHook(() => useUpdateCartItem(), { wrapper });
    const remove = renderHook(() => useRemoveCartItem(), { wrapper });

    await act(async () => {
      await add.result.current.mutateAsync({ variantId: "var_1", quantity: 2 });
      await update.result.current.mutateAsync({ itemId: "citem_1", quantity: 3 });
      await remove.result.current.mutateAsync("citem_1");
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      new URL("/v1/cart/items", "http://localhost:3000"),
      {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId: "var_1", quantity: 2 }),
      },
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      new URL("/v1/cart/items/citem_1", "http://localhost:3000"),
      {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: 3 }),
      },
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      new URL("/v1/cart/items/citem_1", "http://localhost:3000"),
      {
        method: "DELETE",
        credentials: "include",
        headers: undefined,
        body: undefined,
      },
    );
    expect(queryClient.getQueryData(cartQueryKey)).toEqual({ data: cart });
  });
});

function queryWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
