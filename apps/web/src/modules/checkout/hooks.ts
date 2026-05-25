import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import { apiGet, apiPatch, apiPost } from "@/modules/shared/api";

import type {
  CheckoutAddress,
  CheckoutOrderResultPayload,
  CheckoutSession,
  CheckoutSessionPayload,
  CheckoutShippingMethod,
} from "./types";

export const checkoutSessionQueryKey = (checkoutSessionId: string) =>
  ["storefront", "checkout-session", checkoutSessionId] as const;

export const checkoutOrderResultQueryKey = (checkoutSessionId: string) =>
  ["storefront", "checkout-session", checkoutSessionId, "order"] as const;

export const checkoutSessionQueryOptions = (checkoutSessionId: string) =>
  queryOptions({
    queryKey: checkoutSessionQueryKey(checkoutSessionId),
    queryFn: async () =>
      apiGet<CheckoutSessionPayload>(`/v1/checkout-sessions/${checkoutSessionId}`),
    retry: false,
    select: (payload) => payload.data,
  });

export function useCreateCheckoutSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => apiPost<CheckoutSessionPayload>("/v1/checkout-sessions"),
    onSuccess: (payload) => setCheckoutSessionQueryData(queryClient, payload.data),
  });
}

export function useCheckoutSession(checkoutSessionId: string) {
  return useQuery(checkoutSessionQueryOptions(checkoutSessionId));
}

export function useUpdateCheckoutShippingAddress(checkoutSessionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: NonNullable<CheckoutAddress>) =>
      apiPatch<CheckoutSessionPayload>(
        `/v1/checkout-sessions/${checkoutSessionId}/shipping-address`,
        input,
      ),
    onSuccess: (payload) => setCheckoutSessionQueryData(queryClient, payload.data),
  });
}

export function useUpdateCheckoutShippingMethod(checkoutSessionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: NonNullable<CheckoutShippingMethod>) =>
      apiPatch<CheckoutSessionPayload>(
        `/v1/checkout-sessions/${checkoutSessionId}/shipping-method`,
        input,
      ),
    onSuccess: (payload) => setCheckoutSessionQueryData(queryClient, payload.data),
  });
}

export function useCreateCheckoutPaymentIntent(checkoutSessionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () =>
      apiPost<CheckoutSessionPayload>(
        `/v1/checkout-sessions/${checkoutSessionId}/payment-intent`,
        { idempotencyKey: `storefront:${checkoutSessionId}:payment-intent` },
      ),
    onSuccess: (payload) => setCheckoutSessionQueryData(queryClient, payload.data),
  });
}

export function useCheckoutOrderResult(checkoutSessionId: string) {
  return useQuery({
    queryKey: checkoutOrderResultQueryKey(checkoutSessionId),
    queryFn: async () =>
      apiGet<CheckoutOrderResultPayload>(`/v1/checkout-sessions/${checkoutSessionId}/order`),
    retry: false,
    select: (payload) => payload.data,
    refetchInterval: (query) => (query.state.data?.data.status === "pending" ? 2000 : false),
  });
}

function setCheckoutSessionQueryData(queryClient: QueryClient, session: CheckoutSession) {
  queryClient.setQueryData<CheckoutSessionPayload>(checkoutSessionQueryKey(session.id), {
    data: session,
  });
}
