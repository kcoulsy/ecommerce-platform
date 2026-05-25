import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { apiDelete, apiGet, apiPatch, apiPost } from "@/modules/shared/api";

import type { ApiCart, CartPayload } from "./types";

export const cartQueryKey = ["storefront", "cart"] as const;

export function useCartQuery() {
  return useQuery({
    queryKey: cartQueryKey,
    queryFn: async () => apiGet<CartPayload>("/v1/cart"),
    select: (payload) => payload.data,
  });
}

export function useAddCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { variantId: string; quantity: number }) =>
      apiPost<CartPayload>("/v1/cart/items", input),
    onSuccess: (payload) => setCartQueryData(queryClient, payload.data),
  });
}

export function useUpdateCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { itemId: string; quantity: number }) =>
      apiPatch<CartPayload>(`/v1/cart/items/${input.itemId}`, { quantity: input.quantity }),
    onSuccess: (payload) => setCartQueryData(queryClient, payload.data),
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (itemId: string) => apiDelete<CartPayload>(`/v1/cart/items/${itemId}`),
    onSuccess: (payload) => setCartQueryData(queryClient, payload.data),
  });
}

function setCartQueryData(queryClient: QueryClient, cart: ApiCart) {
  queryClient.setQueryData<CartPayload>(cartQueryKey, { data: cart });
}
