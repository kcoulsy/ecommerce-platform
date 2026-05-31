import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { cartQueryKey } from "@/modules/cart/hooks";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/modules/shared/api";

import type {
  AddressInput,
  CustomerAddressPayload,
  CustomerAddressesPayload,
  CustomerPayload,
  CustomerUpdateInput,
  DownloadsPayload,
  OrderPayload,
  OrdersPayload,
  WishlistPayload,
  WishlistsPayload,
} from "./types";

export const accountQueryKeys = {
  currentUser: ["storefront", "account", "current-user"] as const,
  customer: ["storefront", "account", "customer"] as const,
  addresses: ["storefront", "account", "addresses"] as const,
  orders: ["storefront", "account", "orders"] as const,
  order: (orderId: string) => ["storefront", "account", "orders", orderId] as const,
  wishlists: ["storefront", "account", "wishlists"] as const,
  wishlist: (wishlistId: string) => ["storefront", "account", "wishlists", wishlistId] as const,
  downloads: (orderId?: string) =>
    ["storefront", "account", "downloads", orderId ?? "all"] as const,
};

export function useCurrentUserQuery() {
  return useQuery({
    queryKey: accountQueryKeys.currentUser,
    queryFn: async () => apiGet<CustomerPayload["data"]["user"]>("/v1/auth/me"),
    select: (payload) => payload,
  });
}

export function useCustomerQuery() {
  return useQuery({
    queryKey: accountQueryKeys.customer,
    queryFn: async () => apiGet<CustomerPayload>("/v1/me"),
    select: (payload) => payload.data,
  });
}

export function useUpdateCustomerMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CustomerUpdateInput) =>
      apiPatch<CustomerPayload>("/v1/me", input),
    onSuccess: (payload) => {
      queryClient.setQueryData(accountQueryKeys.customer, payload.data);
    },
  });
}

export function useAddressesQuery() {
  return useQuery({
    queryKey: accountQueryKeys.addresses,
    queryFn: async () => apiGet<CustomerAddressesPayload>("/v1/me/addresses"),
    select: (payload) => payload.data,
  });
}

export function useCreateAddressMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: AddressInput) =>
      apiPost<CustomerAddressPayload>("/v1/me/addresses", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: accountQueryKeys.addresses });
      void queryClient.invalidateQueries({ queryKey: accountQueryKeys.customer });
    },
  });
}

export function useUpdateAddressMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { addressId: string; values: Partial<AddressInput> }) =>
      apiPatch<CustomerAddressPayload>(
        `/v1/me/addresses/${input.addressId}`,
        input.values,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: accountQueryKeys.addresses });
      void queryClient.invalidateQueries({ queryKey: accountQueryKeys.customer });
    },
  });
}

export function useDeleteAddressMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (addressId: string) =>
      apiDelete<CustomerAddressPayload>(`/v1/me/addresses/${addressId}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: accountQueryKeys.addresses });
      void queryClient.invalidateQueries({ queryKey: accountQueryKeys.customer });
    },
  });
}

export function useOrdersQuery() {
  return useQuery({
    queryKey: accountQueryKeys.orders,
    queryFn: async () => apiGet<OrdersPayload>("/v1/me/orders", { limit: 25 }),
    select: (payload) => payload.data,
  });
}

export function useOrderQuery(orderId: string) {
  return useQuery({
    queryKey: accountQueryKeys.order(orderId),
    queryFn: async () => apiGet<OrderPayload>(`/v1/orders/${orderId}`),
    select: (payload) => payload.data,
    enabled: Boolean(orderId),
  });
}

export function useMyDownloadsQuery(orderId?: string) {
  return useQuery({
    queryKey: accountQueryKeys.downloads(orderId),
    queryFn: async () =>
      apiGet<DownloadsPayload>("/v1/me/downloads", orderId ? { orderId } : undefined),
    select: (payload) => payload.data,
  });
}

export function useWishlistsQuery() {
  return useQuery({
    queryKey: accountQueryKeys.wishlists,
    queryFn: async () => apiGet<WishlistsPayload>("/v1/me/wishlists", { limit: 10 }),
    select: (payload) => payload.data,
  });
}

export function useWishlistQuery(wishlistId: string | null) {
  return useQuery({
    queryKey: wishlistId ? accountQueryKeys.wishlist(wishlistId) : accountQueryKeys.wishlists,
    queryFn: async () => apiGet<WishlistPayload>(`/v1/me/wishlists/${wishlistId}`),
    select: (payload) => payload.data,
    enabled: Boolean(wishlistId),
  });
}

export function useRemoveWishlistItemMutation(wishlistId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (itemId: string) =>
      apiDelete<WishlistPayload>(`/v1/me/wishlists/${wishlistId}/items/${itemId}`),
    onSuccess: (payload) => {
      if (wishlistId) {
        queryClient.setQueryData(accountQueryKeys.wishlist(wishlistId), payload.data);
      }
      void queryClient.invalidateQueries({ queryKey: accountQueryKeys.wishlists });
    },
  });
}

export function useMoveWishlistItemToCartMutation(wishlistId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { itemId: string; quantity: number; removeFromWishlist: boolean }) =>
      apiPost<{ data: { wishlist: WishlistPayload["data"]; cartId: string } }>(
        `/v1/me/wishlists/${wishlistId}/items/${input.itemId}/move-to-cart`,
        {
          quantity: input.quantity,
          removeFromWishlist: input.removeFromWishlist,
        },
      ),
    onSuccess: (payload) => {
      if (wishlistId) {
        queryClient.setQueryData(accountQueryKeys.wishlist(wishlistId), payload.data.wishlist);
      }
      void queryClient.invalidateQueries({ queryKey: accountQueryKeys.wishlists });
      void queryClient.invalidateQueries({ queryKey: cartQueryKey });
    },
  });
}
