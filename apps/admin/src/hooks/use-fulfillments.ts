import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export function useFulfillmentsQuery(orderId?: string) {
  return useQuery({
    queryKey: ["admin", "fulfillments", orderId ?? "all"],
    queryFn: async () => {
      if (orderId) {
        const res = await apiClient.v1.admin.orders[":orderId"].fulfillments.$get({ param: { orderId } });
        return res.json();
      }
      return { data: [] };
    },
    enabled: true,
  });
}

export function useCreateFulfillmentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ orderId, data }: { orderId: string; data: unknown }) => {
      const res = await apiClient.v1.admin.orders[":orderId"].fulfillments.$post({ param: { orderId }, json: data as never });
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "fulfillments", variables.orderId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "orders", variables.orderId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });
}

export function useUpdateFulfillmentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: unknown }) => {
      const res = await apiClient.v1.admin.fulfillments[":fulfillmentId"].$patch({ param: { fulfillmentId: id }, json: data as never });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "fulfillments"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });
}

export function useCancelFulfillmentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiClient.v1.admin.fulfillments[":fulfillmentId"].cancel.$post({ param: { fulfillmentId: id } });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "fulfillments"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });
}
